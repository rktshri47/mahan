import { describe, expect, it } from "vitest";
import { amountPaidAhead, amountStillDue, canCustomerChange, isLateCancellation, refundSplit, splitPayment } from "@/lib/refunds";

// Booking on 10 Jan 2027, 9:00 AM Indian time = 03:30 UTC.
const date = "2027-01-10";
const slot = "9:00 AM - 11:00 AM";

describe("cancellation rules", () => {
  it("lets a customer cancel only before work starts", () => {
    expect(canCustomerChange("submitted")).toBe(true);
    expect(canCustomerChange("assigned")).toBe(true);
    expect(canCustomerChange("accepted")).toBe(true);
    expect(canCustomerChange("in_progress")).toBe(false);
    expect(canCustomerChange("completed")).toBe(false);
  });

  it("is early before the provider accepts, however close the booking is", () => {
    expect(isLateCancellation("assigned", date, slot, new Date("2027-01-10T02:30:00Z"))).toBe(false);
    expect(isLateCancellation("submitted", date, slot, new Date("2027-01-10T02:30:00Z"))).toBe(false);
  });

  it("is early when accepted but 24 hours or more remain", () => {
    expect(isLateCancellation("accepted", date, slot, new Date("2027-01-09T03:30:00Z"))).toBe(false);
    expect(isLateCancellation("accepted", date, slot, new Date("2027-01-08T12:00:00Z"))).toBe(false);
  });

  it("is late when accepted and less than 24 hours remain", () => {
    expect(isLateCancellation("accepted", date, slot, new Date("2027-01-09T03:31:00Z"))).toBe(true);
    expect(isLateCancellation("accepted", date, slot, new Date("2027-01-10T01:00:00Z"))).toBe(true);
  });
});

describe("refund rules", () => {
  it("returns 100% on an early cancellation, to the bank or to credit as the customer chooses", () => {
    expect(refundSplit(2000, 0, false, false)).toEqual({ credit: 0, bank: 2000 });
    expect(refundSplit(2000, 0, false, true)).toEqual({ credit: 2000, bank: 0 });
  });

  it("returns a late cancellation only as Customer Credit, never to the bank", () => {
    expect(refundSplit(500, 0, true, false)).toEqual({ credit: 500, bank: 0 });
  });

  it("always returns the part paid from credit back to credit", () => {
    expect(refundSplit(1500, 500, false, false)).toEqual({ credit: 500, bank: 1500 });
    expect(refundSplit(1500, 500, true, false)).toEqual({ credit: 2000, bank: 0 });
  });
});

describe("paying with Customer Credit", () => {
  it("uses credit first and leaves the rest for online payment", () => {
    expect(splitPayment(2000, 500, true)).toEqual({ credit: 500, online: 1500 });
  });

  it("pays in full from credit when the balance covers it", () => {
    expect(splitPayment(2000, 3000, true)).toEqual({ credit: 2000, online: 0 });
  });

  it("uses no credit unless the customer chooses it", () => {
    expect(splitPayment(2000, 500, false)).toEqual({ credit: 0, online: 2000 });
  });

  it("leaves the balance after an advance to be paid later", () => {
    const booking = { total_amount: 2000, advance_amount: 500, advance_paid_at: "2027-01-01T00:00:00Z", payment_method: "cash_on_delivery", payment_status: "pending" };
    expect(amountPaidAhead(booking)).toBe(500);
    expect(amountStillDue(booking)).toBe(1500);
    expect(amountStillDue({ ...booking, payment_method: "online", payment_status: "completed" })).toBe(0);
  });
});
