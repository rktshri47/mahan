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
