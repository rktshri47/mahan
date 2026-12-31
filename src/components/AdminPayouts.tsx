import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { effectiveMinBalance, formatRupees, type WalletSettingsState, type WalletState } from "@/lib/wallet";

interface PayoutRequest {
  id: string;
  provider_id: string;
  amount: number;
  payout_method: string;
  payee_name: string;
  bank_name: string | null;
  account_number: string | null;
  ifsc: string | null;
  upi_id: string | null;
  created_at: string;
  business_name: string;
}

interface PendingAccount {
  provider_id: string;
  account_holder_name: string;
  bank_name: string | null;
  account_number: string | null;
  ifsc: string | null;
  upi_id: string | null;
  business_name: string;
}

interface AdminPayoutsProps {
  wallets: (WalletState & { provider_id: string })[];
  settings: WalletSettingsState | null;
  /** Called after a payout is paid, so the wallet list shows the new balance. */
  onChanged: () => void;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const destination = (row: { payout_method?: string; bank_name: string | null; account_number: string | null; ifsc: string | null; upi_id: string | null }) =>
  [
    row.payout_method !== "upi" && row.account_number ? `${row.bank_name ?? "Bank"} · A/C ${row.account_number} · IFSC ${row.ifsc ?? ""}` : null,
    row.payout_method !== "bank" && row.upi_id ? `UPI ${row.upi_id}` : null,
  ].filter((part): part is string => part !== null);

export function AdminPayouts({ wallets, settings, onChanged }: AdminPayoutsProps) {
  const [requests, setRequests] = useState<PayoutRequest[]>([]);
  const [accounts, setAccounts] = useState<PendingAccount[]>([]);
  const [busy, setBusy] = useState(false);

  const [reviewing, setReviewing] = useState<{ request: PayoutRequest; paid: boolean } | null>(null);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const [rejectingAccount, setRejectingAccount] = useState<PendingAccount | null>(null);
  const [accountNote, setAccountNote] = useState("");

  const load = useCallback(async () => {
    const [requestsRes, accountsRes] = await Promise.all([
      supabase
        .from("wallet_payout_requests")
        .select("id, provider_id, amount, payout_method, payee_name, bank_name, account_number, ifsc, upi_id, created_at, service_providers(business_name)")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(50),
      supabase
        .from("provider_payout_accounts")
        .select("provider_id, account_holder_name, bank_name, account_number, ifsc, upi_id, service_providers(business_name)")
        .eq("status", "pending")
        .order("updated_at", { ascending: true })
        .order("provider_id", { ascending: true })
        .limit(50),
    ]);
    setRequests(
      (requestsRes.data ?? []).map(({ service_providers, ...row }) => ({
        ...row,
        business_name: service_providers?.business_name ?? "Unknown provider",
      })),
    );
    setAccounts(
      (accountsRes.data ?? []).map(({ service_providers, ...row }) => ({
        ...row,
        business_name: service_providers?.business_name ?? "Unknown provider",
      })),
    );
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** True when paying this request would take the wallet below its minimum balance. */
  const notEnough = (request: PayoutRequest) => {
    const wallet = wallets.find((w) => w.provider_id === request.provider_id) ?? null;
    return (wallet?.balance ?? 0) - request.amount < effectiveMinBalance(wallet, settings);
  };

  const submitReview = async () => {
    if (!reviewing) return;
    if (reviewing.paid && reference.trim().length < 4) {
      toast.error("Enter the transfer reference (UTR) number.");
      return;
    }
    if (!reviewing.paid && note.trim().length < 3) {
      toast.error("Please write a reason for rejecting.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_review_payout", {
      p_request_id: reviewing.request.id,
      p_paid: reviewing.paid,
      p_reference: reference.trim(),
      p_notes: note.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not update this payout.");
      return;
    }
    toast.success(reviewing.paid ? "Payout recorded and deducted from the wallet." : "Payout request rejected.");
    setReviewing(null);
    await load();
    onChanged();
  };

  const reviewAccount = async (account: PendingAccount, verified: boolean, reason: string) => {
    if (!verified && reason.trim().length < 3) {
      toast.error("Please write a reason for rejecting.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_review_payout_account", {
      p_provider_id: account.provider_id,
      p_verified: verified,
      p_notes: reason.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not update the payout details.");
      return;
    }
    toast.success(verified ? "Payout details verified." : "Payout details rejected.");
    setRejectingAccount(null);
    await load();
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Payout requests</CardTitle>
          <CardDescription>Transfer the money first, then mark it paid with the reference number.</CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payout requests waiting.</p>
          ) : (
            <div className="divide-y">
              {requests.map((request) => (
                <div key={request.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium truncate">
                      {request.business_name} · {formatRupees(request.amount)}
                    </p>
                    <p className="text-muted-foreground break-words">
                      {request.payee_name} · {destination(request).join(" · ")}
                    </p>
                    <p className="text-muted-foreground">{formatDate(request.created_at)}</p>
                    {notEnough(request) && (
                      <p className="text-status-cancelled">Wallet balance is no longer enough for this payout.</p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" disabled={notEnough(request)}
                      onClick={() => { setReference(""); setNote(""); setReviewing({ request, paid: true }); }}>
                      Mark paid
                    </Button>
                    <Button size="sm" variant="outline"
                      onClick={() => { setReference(""); setNote(""); setReviewing({ request, paid: false }); }}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {accounts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Payout details to verify</CardTitle>
            <CardDescription>Providers can request a payout only after their details are verified.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {accounts.map((account) => (
                <div key={account.provider_id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium truncate">{account.business_name}</p>
                    <p className="text-muted-foreground">{account.account_holder_name}</p>
                    {destination(account).map((line) => (
                      <p key={line} className="text-muted-foreground break-words">{line}</p>
                    ))}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" disabled={busy} onClick={() => void reviewAccount(account, true, "")}>
                      Verify
                    </Button>
                    <Button size="sm" variant="outline" disabled={busy}
                      onClick={() => { setAccountNote(""); setRejectingAccount(account); }}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={reviewing !== null} onOpenChange={(open) => { if (!open) setReviewing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{reviewing?.paid ? "Mark payout as paid" : "Reject payout"}</DialogTitle>
            <DialogDescription>
              {reviewing ? `${reviewing.request.business_name} · ${formatRupees(reviewing.request.amount)}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {reviewing?.paid && (
              <div className="space-y-2">
                <Label htmlFor="payout-ref">Transfer reference (UTR) number</Label>
                <Input id="payout-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="payout-note">{reviewing?.paid ? "Note (optional)" : "Reason"}</Label>
              <Textarea id="payout-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(null)} disabled={busy}>Cancel</Button>
            <Button onClick={submitReview} disabled={busy}>
              {busy ? "Saving..." : reviewing?.paid ? "Paid — deduct from wallet" : "Reject request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectingAccount !== null} onOpenChange={(open) => { if (!open) setRejectingAccount(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject payout details</DialogTitle>
            <DialogDescription>{rejectingAccount?.business_name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="account-note">Reason</Label>
            <Textarea id="account-note" rows={2} value={accountNote} onChange={(e) => setAccountNote(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectingAccount(null)} disabled={busy}>Cancel</Button>
            <Button disabled={busy} onClick={() => { if (rejectingAccount) void reviewAccount(rejectingAccount, false, accountNote); }}>
              {busy ? "Saving..." : "Reject details"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
