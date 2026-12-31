// Cancellation, refund and Customer Credit rules shared by the customer and admin screens.
// The database enforces the same rules; this only decides what the screens show.

/** A customer can cancel or reschedule only before work starts. */
export const CHANGEABLE_STATUSES = ["submitted", "assigned", "accepted"] as const;

export const canCustomerChange = (status: string): boolean =>
  (CHANGEABLE_STATUSES as readonly string[]).includes(status);

/** Customers with this many cancellations in 90 days are flagged to the admin. */
export const REPEAT_CANCEL_WARNING = 3;

const LATE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Start of a booking slot such as "9:00 AM - 11:00 AM" on a date, in Indian time. */
export function bookingStart(bookingDate: string, bookingTime: string): Date {
  const match = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(bookingTime);
  let hour = Number(match?.[1] ?? 0);
  const minute = match?.[2] ?? "00";
  const meridiem = match?.[3]?.toUpperCase();
  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;
  return new Date(`${bookingDate}T${String(hour).padStart(2, "0")}:${minute}:00+05:30`);
}

/** Late = the provider has accepted and the booking starts in less than 24 hours. */
export function isLateCancellation(status: string, bookingDate: string, bookingTime: string, now: Date): boolean {
  return status === "accepted" && bookingStart(bookingDate, bookingTime).getTime() - now.getTime() < LATE_WINDOW_MS;
}

export interface RefundSplit {
  /** Goes back to the customer's Mangal Hands Credit. */
  credit: number;
  /** Goes back to the original payment method. */
  bank: number;
}

/**
 * Where a cancelled booking's money goes. Everything paid is returned; what was paid from
 * credit always returns to credit, and a late cancellation returns only as credit.
 */
export function refundSplit(paidOnline: number, paidFromCredit: number, late: boolean, toCredit: boolean): RefundSplit {
  if (late || toCredit) return { credit: paidOnline + paidFromCredit, bank: 0 };
  return { credit: paidFromCredit, bank: paidOnline };
}

export interface PaymentSplit {
  credit: number;
  online: number;
}

/** How an amount due is paid: credit first when the customer chooses it, the rest online. */
export function splitPayment(due: number, creditBalance: number, useCredit: boolean): PaymentSplit {
  const credit = useCredit ? Math.max(0, Math.min(creditBalance, due)) : 0;
  return { credit, online: due - credit };
}

interface PaidState {
  total_amount?: number | null;
  advance_amount?: number | null;
  advance_paid_at?: string | null;
  payment_method?: string | null;
  payment_status?: string | null;
}

/** What the customer has already paid online or with credit for a booking that is still open. */
export function amountPaidAhead(booking: PaidState): number {
  const fullyPaid =
    booking.payment_method != null && booking.payment_method !== "cash_on_delivery" && booking.payment_status === "completed";
  if (fullyPaid) return booking.total_amount ?? 0;
  return booking.advance_paid_at ? (booking.advance_amount ?? 0) : 0;
}

/** What is still to be paid for the job (in cash to the provider, or online). */
export const amountStillDue = (booking: PaidState): number =>
  Math.max(0, (booking.total_amount ?? 0) - amountPaidAhead(booking));

export const CUSTOMER_CREDIT_LABELS: Record<string, string> = {
  refund_credit: "Refund",
  booking_payment: "Paid for booking",
  admin_credit: "Credit from Mangal Hands",
  admin_debit: "Adjustment by Mangal Hands",
};

export const customerCreditLabel = (entryType: string): string =>
  CUSTOMER_CREDIT_LABELS[entryType] ?? entryType.replace(/_/g, " ");
