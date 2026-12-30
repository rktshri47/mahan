// Provider wallet rules shared by the provider and admin screens.
// The database enforces the same rules; this only decides what the screens show.

export interface WalletState {
  balance: number;
  min_balance_override: number | null;
  status: string;
}

export interface WalletSettingsState {
  min_balance: number;
}

export const formatRupees = (amount: number): string =>
  `${amount < 0 ? "-" : ""}₹${Math.abs(amount).toLocaleString("en-IN")}`;

/** The minimum balance that applies to one provider: their own, else the general one. */
export function effectiveMinBalance(
  wallet: Pick<WalletState, "min_balance_override"> | null,
  settings: WalletSettingsState | null,
): number {
  return wallet?.min_balance_override ?? settings?.min_balance ?? 0;
}

/** Why a provider cannot accept a new job right now, or null when they can. */
export function acceptBlockReason(
  wallet: WalletState | null,
  settings: WalletSettingsState | null,
): string | null {
  if (wallet?.status === "frozen") {
    return "Your wallet is on hold. Please contact the admin.";
  }
  const min = effectiveMinBalance(wallet, settings);
  if ((wallet?.balance ?? 0) < min) {
    return `Wallet balance is below the minimum of ${formatRupees(min)}. Recharge to accept new jobs.`;
  }
  return null;
}

export const WALLET_ENTRY_LABELS: Record<string, string> = {
  admin_credit: "Credit from admin",
  admin_debit: "Adjustment by admin",
  manual_recharge: "Recharge",
  commission_deduct: "Job commission",
  job_earning_credit: "Job earning",
  refund_credit: "Refund",
  payout_debit: "Payout",
};

export const walletEntryLabel = (entryType: string): string =>
  WALLET_ENTRY_LABELS[entryType] ?? entryType.replace(/_/g, " ");

/** Money a provider may withdraw: what is above their minimum balance, less payouts already requested. */
export function withdrawableAmount(balance: number, minBalance: number, pendingPayouts: number): number {
  return Math.max(0, balance - minBalance - pendingPayouts);
}

export type PayoutAccountStatus = "pending" | "verified" | "rejected";

/** Why a provider cannot ask for a payout right now, or null when they can. */
export function payoutBlockReason(
  walletStatus: string | null,
  accountStatus: string | null,
  available: number,
): string | null {
  if (walletStatus === "frozen") return "Your wallet is on hold. Please contact the admin.";
  if (accountStatus === null) return "Add your bank or UPI details to receive payouts.";
  if (accountStatus === "rejected") return "Your payout details were rejected. Please correct them.";
  if (accountStatus !== "verified") return "Your payout details are waiting for admin verification.";
  if (available <= 0) return "Nothing to withdraw yet. The minimum balance stays in your wallet.";
  return null;
}

/** Shows only the last four digits of an account number. */
export const maskAccountNumber = (value: string): string =>
  value.length <= 4 ? value : `${"•".repeat(Math.min(value.length - 4, 8))}${value.slice(-4)}`;

/** True when the customer has already paid for the job online, so the platform holds the money. */
export const isPaidOnline = (paymentMethod: string | null | undefined, paymentStatus: string | null | undefined): boolean =>
  paymentMethod != null && paymentMethod !== "cash_on_delivery" && paymentStatus === "completed";

/** What an online-paid job adds to the provider's wallet on completion: the amount paid minus the commission. */
export function onlineJobWalletCredit(paidAmount: number, commission: number | null, commissionStatus: string | null): number {
  const charged = commissionStatus === "waived" ? 0 : (commission ?? 0);
  return paidAmount - charged;
}
