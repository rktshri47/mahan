// Client-safe payment rules shared by the browser and the server.
import { z } from "zod";

/** Pro membership prices in rupees. The server charges from this list, never from the browser. */
export const MEMBERSHIP_PRICES = { monthly: 299, annual: 2999 } as const;
export type MembershipPlan = keyof typeof MEMBERSHIP_PRICES;

/** Razorpay amounts are whole paise. */
export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/** An order counts as paid only when Razorpay says so and the full expected amount arrived. */
export function orderIsPaid(order: { status: string; amount_paid: number }, expectedPaise: number): boolean {
  return order.status === "paid" && order.amount_paid === expectedPaise;
}

const webhookSchema = z.object({
  payload: z.object({
    payment: z.object({ entity: z.object({ order_id: z.string().nullish() }) }).optional(),
    order: z.object({ entity: z.object({ id: z.string() }) }).optional(),
  }),
});

/** The Razorpay order a webhook event is about, or null when the event names none. */
export function webhookOrderId(body: unknown): string | null {
  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) return null;
  return parsed.data.payload.payment?.entity.order_id ?? parsed.data.payload.order?.entity.id ?? null;
}

export const startPaymentSchema = z.discriminatedUnion("purpose", [
  z.object({ purpose: z.literal("booking"), bookingId: z.string().uuid(), useCredit: z.boolean() }),
  z.object({ purpose: z.literal("advance"), bookingId: z.string().uuid(), useCredit: z.boolean() }),
  z.object({ purpose: z.literal("booking_charge"), serviceId: z.string().uuid() }),
  z.object({ purpose: z.literal("membership"), plan: z.enum(["monthly", "annual"]) }),
]);
export type StartPaymentInput = z.infer<typeof startPaymentSchema>;

export type StartPaymentResult =
  | { status: "checkout"; orderId: string; rzpOrderId: string; amount: number; currency: string; keyId: string }
  | { status: "paid"; orderId: string }
  | { status: "error"; message: string };

export type OrderState = "paid" | "pending" | "unknown";
