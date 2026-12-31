import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatRupees, maskAccountNumber, payoutBlockReason, withdrawableAmount } from "@/lib/wallet";

interface AccountRow {
  account_holder_name: string;
  bank_name: string | null;
  account_number: string | null;
  ifsc: string | null;
  upi_id: string | null;
  status: string;
  admin_notes: string | null;
}

interface PayoutRow {
  id: string;
  amount: number;
  payout_method: string;
  status: string;
  reference: string | null;
  admin_notes: string | null;
  created_at: string;
}

const ACCOUNT_STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for verification",
  verified: "Verified",
  rejected: "Rejected",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const emptyForm = { holder: "", bank: "", account: "", ifsc: "", upi: "" };

interface ProviderPayoutsProps {
  providerId: string;
  balance: number;
  minBalance: number;
  walletStatus: string | null;
  refreshKey?: number;
  onChanged?: () => void;
}

export function ProviderPayouts({ providerId, balance, minBalance, walletStatus, refreshKey = 0, onChanged }: ProviderPayoutsProps) {
  const [account, setAccount] = useState<AccountRow | null>(null);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const [requestOpen, setRequestOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"bank" | "upi">("bank");

  const load = useCallback(async () => {
    const [accountRes, payoutsRes, pendingRes] = await Promise.all([
      supabase
        .from("provider_payout_accounts")
        .select("account_holder_name, bank_name, account_number, ifsc, upi_id, status, admin_notes")
        .eq("provider_id", providerId)
        .maybeSingle(),
      supabase
        .from("wallet_payout_requests")
        .select("id, amount, payout_method, status, reference, admin_notes, created_at")
        .eq("provider_id", providerId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(5),
      supabase.from("wallet_payout_requests").select("amount").eq("provider_id", providerId).eq("status", "pending"),
    ]);
    setAccount(accountRes.data);
    setPayouts(payoutsRes.data ?? []);
    setPendingTotal((pendingRes.data ?? []).reduce((sum, row) => sum + row.amount, 0));
    setLoading(false);
  }, [providerId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const available = withdrawableAmount(balance, minBalance, pendingTotal);
  const blockReason = payoutBlockReason(walletStatus, account?.status ?? null, available);

  const openEdit = () => {
    setForm({
      holder: account?.account_holder_name ?? "",
      bank: account?.bank_name ?? "",
      account: account?.account_number ?? "",
      ifsc: account?.ifsc ?? "",
      upi: account?.upi_id ?? "",
    });
    setEditOpen(true);
  };

  const saveAccount = async () => {
    if (form.holder.trim().length < 2) {
      toast.error("Enter the account holder name.");
      return;
    }
    if (form.account.trim() === "" && form.upi.trim() === "") {
      toast.error("Add a bank account or a UPI ID.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("save_provider_payout_account", {
      p_account_holder_name: form.holder,
      p_bank_name: form.bank,
      p_account_number: form.account,
      p_ifsc: form.ifsc,
      p_upi_id: form.upi,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not save your payout details.");
      return;
    }
    toast.success("Payout details saved. The admin will verify them.");
    setEditOpen(false);
    await load();
  };

  const openRequest = () => {
    setAmount("");
    setMethod(account?.account_number ? "bank" : "upi");
    setRequestOpen(true);
  };

  const submitRequest = async () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter the amount you want to withdraw.");
      return;
    }
    if (value > available) {
      toast.error(`You can withdraw up to ${formatRupees(available)}.`);
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("provider_request_payout", { p_amount: value, p_method: method });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not send the payout request.");
      return;
    }
    toast.success("Payout request sent. The admin will transfer the amount.");
    setRequestOpen(false);
    await load();
    onChanged?.();
  };

  const cancelRequest = async (id: string) => {
    setBusy(true);
    const { error } = await supabase.rpc("provider_cancel_payout", { p_request_id: id });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not cancel this request.");
      return;
    }
    toast.success("Payout request cancelled.");
    await load();
    onChanged?.();
  };

  if (loading) return null;

  return (
    <Card>
      <CardHeader>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <CardTitle className="text-lg">Payouts</CardTitle>
            <CardDescription>
              Available to withdraw: <span className="font-semibold text-foreground">{formatRupees(available)}</span>
              {pendingTotal > 0 ? ` · ${formatRupees(pendingTotal)} already requested` : ""}
            </CardDescription>
          </div>
          <Button className="shrink-0" variant="outline" onClick={openRequest} disabled={blockReason !== null}>
            Request payout
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {blockReason && <p className="text-sm text-muted-foreground">{blockReason}</p>}

        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-md border p-3 text-sm">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">Payout details</p>
              {account && (
                <Badge
                  variant="outline"
                  className={
                    account.status === "verified"
                      ? "bg-status-completed-bg text-status-completed"
                      : account.status === "rejected"
                        ? "bg-status-cancelled-bg text-status-cancelled"
                        : ""
                  }
                >
                  {ACCOUNT_STATUS_LABEL[account.status] ?? account.status}
                </Badge>
              )}
            </div>
            {account ? (
              <>
                <p className="text-muted-foreground truncate">{account.account_holder_name}</p>
                {account.account_number && (
                  <p className="text-muted-foreground truncate">
                    {account.bank_name} · {maskAccountNumber(account.account_number)} · {account.ifsc}
                  </p>
                )}
                {account.upi_id && <p className="text-muted-foreground break-all">UPI {account.upi_id}</p>}
                {account.status === "rejected" && account.admin_notes && (
                  <p className="text-status-cancelled">Reason: {account.admin_notes}</p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">No bank account or UPI ID added yet.</p>
            )}
          </div>
          <Button size="sm" variant="outline" className="shrink-0" onClick={openEdit}>
            {account ? "Edit" : "Add"}
          </Button>
        </div>

        {payouts.length > 0 && (
          <div className="divide-y">
            {payouts.map((payout) => (
              <div key={payout.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{formatRupees(payout.amount)}</p>
                  <p className="text-muted-foreground truncate">
                    {payout.payout_method === "upi" ? "UPI" : "Bank transfer"} · {formatDate(payout.created_at)}
                    {payout.reference ? ` · UTR ${payout.reference}` : ""}
                  </p>
                  {payout.status === "rejected" && payout.admin_notes && (
                    <p className="text-muted-foreground">Reason: {payout.admin_notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="capitalize">
                    {payout.status === "pending" ? "Waiting" : payout.status}
                  </Badge>
                  {payout.status === "pending" && (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void cancelRequest(payout.id)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Payout details</DialogTitle>
            <DialogDescription>
              Add a bank account, a UPI ID, or both. Only you and the admin can see these. Any change is verified again by the admin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="po-holder">Account holder name</Label>
              <Input id="po-holder" value={form.holder} onChange={(e) => setForm((f) => ({ ...f, holder: e.target.value }))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="po-bank">Bank name</Label>
                <Input id="po-bank" value={form.bank} onChange={(e) => setForm((f) => ({ ...f, bank: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="po-ifsc">IFSC code</Label>
                <Input id="po-ifsc" value={form.ifsc} maxLength={11} className="uppercase"
                  onChange={(e) => setForm((f) => ({ ...f, ifsc: e.target.value.toUpperCase() }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-account">Account number</Label>
              <Input id="po-account" inputMode="numeric" value={form.account}
                onChange={(e) => setForm((f) => ({ ...f, account: e.target.value.replace(/\D/g, "") }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="po-upi">UPI ID</Label>
              <Input id="po-upi" value={form.upi} placeholder="name@bank"
                onChange={(e) => setForm((f) => ({ ...f, upi: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={saveAccount} disabled={busy}>{busy ? "Saving..." : "Save details"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request payout</DialogTitle>
            <DialogDescription>
              You can withdraw up to {formatRupees(available)}. The minimum balance of {formatRupees(minBalance)} stays in your wallet.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="po-amount">Amount (₹)</Label>
              <Input id="po-amount" type="number" inputMode="numeric" min={1} max={available} value={amount}
                onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Send to</Label>
              <Select value={method} onValueChange={(v) => setMethod(v === "upi" ? "upi" : "bank")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {account?.account_number && (
                    <SelectItem value="bank">Bank account {maskAccountNumber(account.account_number)}</SelectItem>
                  )}
                  {account?.upi_id && <SelectItem value="upi">UPI {account.upi_id}</SelectItem>}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRequestOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={submitRequest} disabled={busy}>{busy ? "Sending..." : "Send request"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
