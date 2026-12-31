import { describe, expect, it } from "vitest";
import { MEMBERSHIP_PRICES, orderIsPaid, toPaise, webhookOrderId } from "@/lib/razorpay";

describe("Razorpay payment rules", () => {
  it("charges Pro membership at ₹299 a month and ₹2,999 a year", () => {
    expect(MEMBERSHIP_PRICES).toEqual({ monthly: 299, annual: 2999 });
  });

  it("sends rupees to Razorpay as whole paise", () => {
    expect(toPaise(499)).toBe(49900);
    expect(toPaise(149.5)).toBe(14950);
  });

  it("treats an order as paid only when the full amount arrived", () => {
    expect(orderIsPaid({ status: "paid", amount_paid: 49900 }, 49900)).toBe(true);
    expect(orderIsPaid({ status: "paid", amount_paid: 100 }, 49900)).toBe(false);
    expect(orderIsPaid({ status: "attempted", amount_paid: 49900 }, 49900)).toBe(false);
    expect(orderIsPaid({ status: "created", amount_paid: 0 }, 49900)).toBe(false);
  });

  it("reads the order a webhook event is about and ignores anything else", () => {
    expect(webhookOrderId({ payload: { payment: { entity: { order_id: "order_A" } } } })).toBe("order_A");
    expect(webhookOrderId({ payload: { order: { entity: { id: "order_B" } } } })).toBe("order_B");
    expect(webhookOrderId({ payload: {} })).toBeNull();
    expect(webhookOrderId("paid")).toBeNull();
  });
});
