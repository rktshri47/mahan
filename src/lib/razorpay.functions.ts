import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MEMBERSHIP_PRICES, startPaymentSchema, type OrderState, type StartPaymentResult } from "./razorpay";
import { confirmOrder, startOrder } from "./razorpay.server";

const quoteSchema = z.object({ online: z.number(), credit: z.number() });

/** Works out the amount on the server and prepares a Razorpay order for the signed-in customer. */
export const startRazorpayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => startPaymentSchema.parse(d))
  .handler(async ({ data, context }): Promise<StartPaymentResult> => {
    const { supabase, userId } = context;
    const base = { userId, credit: 0, bookingId: null, serviceId: null, plan: null };
    try {
      if (data.purpose === "membership") {
        return await startOrder({ ...base, purpose: "membership", amount: MEMBERSHIP_PRICES[data.plan], plan: data.plan });
      }
      if (data.purpose === "booking_charge") {
        const { data: charge, error } = await supabase
          .from("service_category_charges")
          .select("booking_charge")
          .eq("service_id", data.serviceId)
          .eq("is_active", true)
          .limit(1)
          .maybeSingle();
        if (error) throw new Error("Could not read the booking charge");
        const amount = charge?.booking_charge ?? 0;
        if (amount <= 0) return { status: "error", message: "This service has no booking charge." };
        return await startOrder({ ...base, purpose: "booking_charge", amount, serviceId: data.serviceId });
      }
      const { data: quote, error } = await supabase.rpc("customer_quote_booking_payment", {
        p_booking_id: data.bookingId,
        p_kind: data.purpose,
        p_use_credit: data.useCredit,
      });
      if (error) return { status: "error", message: error.message || "This booking cannot be paid right now." };
      const { online, credit } = quoteSchema.parse(quote);
      if (online <= 0) return { status: "error", message: "Nothing is left to pay online for this booking." };
      return await startOrder({ ...base, purpose: data.purpose, amount: online, credit, bookingId: data.bookingId });
    } catch (error) {
      console.error("Starting a Razorpay payment failed", error instanceof Error ? error.message : error);
      return { status: "error", message: "Online payment could not be started. Please try again." };
    }
  });

/** Checks one of the customer's own orders with Razorpay and records it if it was paid. */
export const confirmRazorpayPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ status: OrderState }> => {
    const { data: own } = await context.supabase
      .from("razorpay_orders")
      .select("id")
      .eq("id", data.orderId)
      .maybeSingle();
    if (!own) return { status: "unknown" };
    try {
      return { status: await confirmOrder(own.id) };
    } catch {
      return { status: "pending" };
    }
  });

/** Picks up payments finished outside the app (for example in a UPI app) for the signed-in customer. */
export const syncPendingRazorpayPayments = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ paid: number }> => {
    const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const { data: pending } = await context.supabase
      .from("razorpay_orders")
      .select("id")
      .eq("user_id", context.userId)
      .eq("status", "pending")
      .not("rzp_order_id", "is", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5);
    let paid = 0;
    for (const order of pending ?? []) {
      try {
        if ((await confirmOrder(order.id)) === "paid") paid += 1;
      } catch {
        // Left pending; the webhook or the next visit tries again.
      }
    }
    return { paid };
  });
