// Server-only Razorpay helpers. Every call goes through the connector gateway.
import { z } from "zod";
import { orderIsPaid, toPaise, type MembershipPlan, type OrderState, type StartPaymentResult } from "./razorpay";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/razorpay";

function razorpayEnv() {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["RAZORPAY_CONNECTION_KEY"];
  const keyId = process.env["RAZORPAY_CONNECTION_KEY_ID"];
  if (!lovableKey || !connectionKey || !keyId) throw new Error("Razorpay is not connected");
  return { lovableKey, connectionKey, keyId };
}

async function razorpay(path: string, init: { method?: string; body?: unknown } = {}): Promise<unknown> {
  const { lovableKey, connectionKey } = razorpayEnv();
  const response = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`Razorpay ${path} failed [${response.status}]: ${errorBody}`);
    throw new Error(`Razorpay request failed [${response.status}]`);
  }
  return response.json();
}

const orderSchema = z.object({ id: z.string(), status: z.string(), amount_paid: z.number() });
const paymentSchema = z.object({ id: z.string(), status: z.string(), amount: z.number() });
const paymentsSchema = z.object({ items: z.array(paymentSchema) });

/**
 * The only code that marks an order paid. It asks Razorpay for the stored order and records the
 * payment once, through razorpay_fulfil_order. Safe to call any number of times.
 */
export async function confirmOrder(orderId: string): Promise<OrderState> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order, error } = await supabaseAdmin
    .from("razorpay_orders")
    .select("id, amount, status, rzp_order_id")
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw new Error("Could not read the payment");
  if (!order) return "unknown";
  if (order.status === "paid") return "paid";
  if (!order.rzp_order_id) return "pending";

  const expected = toPaise(order.amount);
  const remote = orderSchema.parse(await razorpay(`orders/${order.rzp_order_id}`));
  let paymentId: string | null = null;
  if (orderIsPaid(remote, expected)) {
    const payments = paymentsSchema.parse(await razorpay(`orders/${order.rzp_order_id}/payments`));
    paymentId = payments.items.find((p) => p.status === "captured")?.id ?? null;
  } else if (remote.status === "attempted") {
    const payments = paymentsSchema.parse(await razorpay(`orders/${order.rzp_order_id}/payments`));
    const authorized = payments.items.find((p) => p.status === "authorized");
    if (!authorized) return "pending";
    const captured = paymentSchema.parse(
      await razorpay(`payments/${authorized.id}/capture`, { method: "POST", body: { amount: expected, currency: "INR" } }),
    );
    if (captured.status !== "captured" || captured.amount !== expected) return "pending";
    paymentId = captured.id;
  } else {
    return "pending";
  }

  const { error: fulfilError } = await supabaseAdmin.rpc("razorpay_fulfil_order", {
    p_order_id: order.id,
    p_payment_id: paymentId ?? order.rzp_order_id,
  });
  if (fulfilError) {
    console.error("Recording a confirmed Razorpay payment failed", fulfilError.message);
    throw new Error("Could not record the payment");
  }
  return "paid";
}

/** The app's order for a Razorpay order id, or null when this app holds none. */
export async function findOrderIdByGatewayId(rzpOrderId: string): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("razorpay_orders")
    .select("id")
    .eq("rzp_order_id", rzpOrderId)
    .maybeSingle();
  if (error) throw new Error("Could not read the payment");
  return data?.id ?? null;
}

interface NewOrder {
  userId: string;
  purpose: "booking" | "advance" | "booking_charge" | "membership";
  /** Rupees to collect online, already worked out on the server. */
  amount: number;
  /** Customer Credit to deduct once the online part succeeds. */
  credit: number;
  bookingId: string | null;
  serviceId: string | null;
  plan: MembershipPlan | null;
}

/** Creates (or reuses) the pending order for a payment and returns what Checkout needs to open. */
export async function startOrder(input: NewOrder): Promise<StartPaymentResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  if (input.purpose === "booking_charge") {
    // A charge already paid for a booking that was never saved is used first.
    const { data: unused } = await supabaseAdmin
      .from("razorpay_orders")
      .select("id")
      .eq("user_id", input.userId)
      .eq("purpose", "booking_charge")
      .eq("status", "paid")
      .is("used_booking_id", null)
      .gte("amount", input.amount)
      .limit(1);
    const paidOrder = unused?.[0];
    if (paidOrder) return { status: "paid", orderId: paidOrder.id };
  }

  let query = supabaseAdmin
    .from("razorpay_orders")
    .select("id, rzp_order_id")
    .eq("user_id", input.userId)
    .eq("purpose", input.purpose)
    .eq("status", "pending")
    .eq("amount", input.amount)
    .eq("credit_amount", input.credit);
  if (input.bookingId) query = query.eq("booking_id", input.bookingId);
  if (input.serviceId) query = query.eq("service_id", input.serviceId);
  if (input.plan) query = query.eq("plan", input.plan);
  const { data: pending, error: pendingError } = await query.order("created_at", { ascending: false }).limit(1);
  if (pendingError) throw new Error("Could not read the payment");

  let orderId = pending?.[0]?.id ?? null;
  let rzpOrderId = pending?.[0]?.rzp_order_id ?? null;
  if (orderId && rzpOrderId) {
    // The customer may have paid this one already, for example in their UPI app.
    if ((await confirmOrder(orderId)) === "paid") return { status: "paid", orderId };
  } else {
    if (!orderId) {
      const { data: created, error: createError } = await supabaseAdmin
        .from("razorpay_orders")
        .insert({
          user_id: input.userId,
          purpose: input.purpose,
          amount: input.amount,
          credit_amount: input.credit,
          booking_id: input.bookingId,
          service_id: input.serviceId,
          plan: input.plan,
        })
        .select("id")
        .single();
      if (createError) throw new Error("Could not start the payment");
      orderId = created.id;
    }
    const remote = z.object({ id: z.string() }).parse(
      await razorpay("orders", {
        method: "POST",
        body: { amount: toPaise(input.amount), currency: "INR", receipt: orderId, notes: { orderId, purpose: input.purpose } },
      }),
    );
    rzpOrderId = remote.id;
    const { error: saveError } = await supabaseAdmin
      .from("razorpay_orders")
      .update({ rzp_order_id: rzpOrderId })
      .eq("id", orderId);
    if (saveError) throw new Error("Could not start the payment");
  }

  return {
    status: "checkout",
    orderId,
    rzpOrderId,
    amount: toPaise(input.amount),
    currency: "INR",
    keyId: razorpayEnv().keyId,
  };
}
