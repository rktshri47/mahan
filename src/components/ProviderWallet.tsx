import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Wallet, Plus } from "lucide-react";
import { acceptBlockReason, effectiveMinBalance, formatRupees, walletEntryLabel } from "@/lib/wallet";
import { ProviderPayouts } from "@/components/ProviderPayouts";

interface WalletRow {
  balance: number;
  min_balance_override: number | null;
  status: string;
}

interface SettingsRow {
  min_balance: number;
  recharge_upi_id: string | null;
  recharge_payee_name: string | null;
}

interface LedgerRow {
  id: string;
  entry_type: string;
  amount: number;
  balance_after: number;
  reference: string | null;
  notes: string | null;
  created_at: string;
}

interface RechargeRow {
  id: string;
  amount: number;
  reference: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

const PAGE_SIZE = 20;

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

interface ProviderWalletProps {
  providerId: string;
  /** Changes when the parent wants the wallet re-read, e.g. after a job is completed. */
  refreshKey?: number;
  onChanged?: () => void;
}

export function ProviderWallet({ providerId, refreshKey = 0, onChanged }: ProviderWalletProps) {
  const [wallet, setWallet] = useState<WalletRow | null>(null);
  const [settings, setSettings] = useState<SettingsRow | null>(null);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [requests, setRequests] = useState<RechargeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const [walletRes, settingsRes, ledgerRes, requestsRes] = await Promise.all([
      supabase.from("provider_wallets").select("balance, min_balance_override, status").eq("provider_id", providerId).maybeSingle(),
      supabase.from("wallet_settings").select("min_balance, recharge_upi_id, recharge_payee_name").maybeSingle(),
      supabase
        .from("wallet_ledger")
        .select("id, entry_type, amount, balance_after, reference, notes, created_at")
        .eq("provider_id", providerId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(0, PAGE_SIZE),
      supabase
        .from("wallet_recharge_requests")
        .select("id, amount, reference, status, admin_notes, created_at")
        .eq("provider_id", providerId)
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
    setWallet(walletRes.data);
    setSettings(settingsRes.data);
    const rows = ledgerRes.data ?? [];
    setLedger(rows.slice(0, PAGE_SIZE));
    setHasMore(rows.length > PAGE_SIZE);
    setRequests(requestsRes.data ?? []);
    setLoading(false);
  }, [providerId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  const loadMore = async () => {
    const { data } = await supabase
      .from("wallet_ledger")
      .select("id, entry_type, amount, balance_after, reference, notes, created_at")
      .eq("provider_id", providerId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(ledger.length, ledger.length + PAGE_SIZE);
    const rows = data ?? [];
    setLedger((prev) => [...prev, ...rows.slice(0, PAGE_SIZE)]);
    setHasMore(rows.length > PAGE_SIZE);
  };

  const submitRecharge = async () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter the amount you paid.");
      return;
    }
    if (reference.trim().length < 4) {
      toast.error("Enter the UPI reference (UTR) number of your payment.");
      return;
    }
    setSubmitting(true);
    const { error } = await supabase
      .from("wallet_recharge_requests")
      .insert({ provider_id: providerId, amount: value, reference: reference.trim() });
    setSubmitting(false);
    if (error) {
      toast.error(
        error.code === "23505"
          ? "This reference number has already been submitted."
          : "Could not submit the recharge request. Please try again.",
      );
      return;
    }
    toast.success("Recharge request sent. Your balance updates once the admin approves it.");
    setRechargeOpen(false);
    setAmount("");
    setReference("");
    await load();
    onChanged?.();
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground py-8 text-center">Loading wallet...</p>;
  }

  const balance = wallet?.balance ?? 0;
  const minBalance = effectiveMinBalance(wallet, settings);
  const blockReason = acceptBlockReason(wallet, settings);
  const pendingRequests = requests.filter((r) => r.status === "pending");

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <div className="min-w-0 space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Wallet className="w-4 h-4 shrink-0" />
                Wallet balance
              </p>
              <p className={`text-3xl font-bold ${balance < minBalance ? "text-status-cancelled" : "text-foreground"}`}>
                {formatRupees(balance)}
              </p>
              <p className="text-sm text-muted-foreground">Minimum required: {formatRupees(minBalance)}</p>
            </div>
            <Button onClick={() => setRechargeOpen(true)} className="shrink-0">
              <Plus className="w-4 h-4 mr-1" />
              Recharge
            </Button>
          </div>
          {blockReason ? (
            <p className="mt-4 rounded-md bg-status-cancelled-bg px-3 py-2 text-sm text-status-cancelled">{blockReason}</p>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">You can accept new jobs.</p>
          )}
        </CardContent>
      </Card>

      <ProviderPayouts
        providerId={providerId}
        balance={balance}
        minBalance={minBalance}
        walletStatus={wallet?.status ?? null}
        refreshKey={refreshKey}
        onChanged={() => void load()}
      />

      {requests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recharge requests</CardTitle>
            {pendingRequests.length > 0 && (
              <CardDescription>{pendingRequests.length} waiting for admin approval</CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {requests.map((request) => (
              <div key={request.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{formatRupees(request.amount)}</p>
                  <p className="text-muted-foreground truncate">
                    UTR {request.reference} · {formatDate(request.created_at)}
                  </p>
                  {request.admin_notes && <p className="text-muted-foreground">Note: {request.admin_notes}</p>}
                </div>
                <Badge variant="outline" className="shrink-0 capitalize">
                  {request.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Wallet history</CardTitle>
          <CardDescription>Every credit and deduction on your wallet</CardDescription>
        </CardHeader>
        <CardContent>
          {ledger.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No wallet activity yet.</p>
          ) : (
            <div className="divide-y">
              {ledger.map((entry) => (
                <div key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{walletEntryLabel(entry.entry_type)}</p>
                    <p className="text-muted-foreground truncate">
                      {formatDate(entry.created_at)}
                      {entry.reference ? ` · ${entry.reference}` : ""}
                    </p>
                    {entry.notes && <p className="text-muted-foreground">{entry.notes}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`font-semibold ${entry.amount < 0 ? "text-status-cancelled" : "text-status-completed"}`}>
                      {entry.amount > 0 ? "+" : ""}
                      {formatRupees(entry.amount)}
                    </p>
                    <p className="text-xs text-muted-foreground">Balance {formatRupees(entry.balance_after)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {hasMore && (
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={loadMore}>
              Show older entries
            </Button>
          )}
        </CardContent>
      </Card>

      <Dialog open={rechargeOpen} onOpenChange={setRechargeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Recharge wallet</DialogTitle>
            <DialogDescription>
              {settings?.recharge_upi_id
                ? "Pay by UPI to the ID below, then enter the amount and the reference (UTR) number."
                : "Pay the admin by UPI, then enter the amount and the reference (UTR) number. Contact the admin for payment details."}
            </DialogDescription>
          </DialogHeader>
          {settings?.recharge_upi_id && (
            <div className="rounded-md bg-muted px-3 py-2 text-sm">
              <p className="font-medium break-all">{settings.recharge_upi_id}</p>
              {settings.recharge_payee_name && <p className="text-muted-foreground">{settings.recharge_payee_name}</p>}
            </div>
          )}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="recharge-amount">Amount paid (₹)</Label>
              <Input
                id="recharge-amount"
                type="number"
                inputMode="numeric"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="recharge-reference">UPI reference (UTR) number</Label>
              <Input id="recharge-reference" value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRechargeOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={submitRecharge} disabled={submitting}>
              {submitting ? "Sending..." : "Send request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
