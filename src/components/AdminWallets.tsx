import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { acceptBlockReason, effectiveMinBalance, formatRupees, walletEntryLabel } from "@/lib/wallet";
import { AdminPayouts } from "@/components/AdminPayouts";
import { AdminRefunds } from "@/components/AdminRefunds";

interface Settings {
  min_balance: number;
  default_commission: number;
  recharge_upi_id: string | null;
  recharge_payee_name: string | null;
  demo_payments_enabled: boolean;
}

interface WalletRow {
  provider_id: string;
  balance: number;
  min_balance_override: number | null;
  status: string;
  business_name: string;
  provider_status: string;
}

interface RechargeRequest {
  id: string;
  amount: number;
  reference: string;
  created_at: string;
  business_name: string;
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

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function AdminWallets() {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [settingsForm, setSettingsForm] = useState({ min_balance: "", default_commission: "", upi: "", payee: "", demo: true });
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [requests, setRequests] = useState<RechargeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [onlyLow, setOnlyLow] = useState(false);

  const [managed, setManaged] = useState<WalletRow | null>(null);
  const [adjustType, setAdjustType] = useState<"admin_credit" | "admin_debit">("admin_credit");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReference, setAdjustReference] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [ruleMin, setRuleMin] = useState("");
  const [ruleFrozen, setRuleFrozen] = useState(false);
  const [history, setHistory] = useState<LedgerRow[]>([]);
  const [busy, setBusy] = useState(false);

  const [reviewing, setReviewing] = useState<{ request: RechargeRequest; approve: boolean } | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const load = useCallback(async () => {
    const [settingsRes, walletsRes, requestsRes] = await Promise.all([
      supabase.from("wallet_settings").select("min_balance, default_commission, recharge_upi_id, recharge_payee_name, demo_payments_enabled").maybeSingle(),
      supabase
        .from("provider_wallets")
        .select("provider_id, balance, min_balance_override, status, service_providers(business_name, status)")
        .order("provider_id"),
      supabase
        .from("wallet_recharge_requests")
        .select("id, amount, reference, created_at, service_providers(business_name)")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(50),
    ]);

    if (settingsRes.data) {
      setSettings(settingsRes.data);
      setSettingsForm({
        min_balance: String(settingsRes.data.min_balance),
        default_commission: String(settingsRes.data.default_commission),
        upi: settingsRes.data.recharge_upi_id ?? "",
        payee: settingsRes.data.recharge_payee_name ?? "",
        demo: settingsRes.data.demo_payments_enabled,
      });
    }
    setWallets(
      (walletsRes.data ?? [])
        .map((w) => ({
          provider_id: w.provider_id,
          balance: w.balance,
          min_balance_override: w.min_balance_override,
          status: w.status,
          business_name: w.service_providers?.business_name ?? "Unknown provider",
          provider_status: w.service_providers?.status ?? "",
        }))
        .sort((a, b) => a.business_name.localeCompare(b.business_name)),
    );
    setRequests(
      (requestsRes.data ?? []).map((r) => ({
        id: r.id,
        amount: r.amount,
        reference: r.reference,
        created_at: r.created_at,
        business_name: r.service_providers?.business_name ?? "Unknown provider",
      })),
    );
    setLoading(false);
    queryClient.invalidateQueries({ queryKey: ["admin-assignment-options"] });
  }, [queryClient]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = async () => {
    const minBalance = Number(settingsForm.min_balance);
    const defaultCommission = Number(settingsForm.default_commission);
    if (!Number.isFinite(minBalance) || minBalance < 0 || !Number.isFinite(defaultCommission) || defaultCommission < 0) {
      toast.error("Enter amounts of zero or more.");
      return;
    }
    setSavingSettings(true);
    const { error } = await supabase
      .from("wallet_settings")
      .update({
        min_balance: minBalance,
        default_commission: defaultCommission,
        recharge_upi_id: settingsForm.upi.trim() || null,
        recharge_payee_name: settingsForm.payee.trim() || null,
        demo_payments_enabled: settingsForm.demo,
      })
      .eq("id", true);
    setSavingSettings(false);
    if (error) {
      toast.error("Could not save the wallet settings.");
      return;
    }
    toast.success("Wallet settings saved.");
    await load();
  };

  const openManage = async (wallet: WalletRow) => {
    setManaged(wallet);
    setAdjustType("admin_credit");
    setAdjustAmount("");
    setAdjustReference("");
    setAdjustReason("");
    setRuleMin(wallet.min_balance_override != null ? String(wallet.min_balance_override) : "");
    setRuleFrozen(wallet.status === "frozen");
    setHistory([]);
    const { data } = await supabase
      .from("wallet_ledger")
      .select("id, entry_type, amount, balance_after, reference, notes, created_at")
      .eq("provider_id", wallet.provider_id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(15);
    setHistory(data ?? []);
  };

  const submitAdjust = async () => {
    if (!managed) return;
    const amount = Number(adjustAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an amount greater than zero.");
      return;
    }
    if (adjustReason.trim().length === 0) {
      toast.error("Please write a reason.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_adjust_wallet", {
      p_provider_id: managed.provider_id,
      p_amount: amount,
      p_entry_type: adjustType,
      p_reference: adjustReference.trim(),
      p_notes: adjustReason.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not update the wallet.");
      return;
    }
    toast.success(adjustType === "admin_credit" ? "Credit added to the wallet." : "Amount deducted from the wallet.");
    setManaged(null);
    await load();
  };

  const submitRules = async () => {
    if (!managed) return;
    const override = ruleMin.trim() === "" ? null : Number(ruleMin);
    if (override !== null && (!Number.isFinite(override) || override < 0)) {
      toast.error("Minimum balance must be zero or more.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_set_wallet_rules", {
      p_provider_id: managed.provider_id,
      // Left out when empty: the general minimum then applies to this provider.
      ...(override !== null ? { p_min_balance_override: override } : {}),
      p_frozen: ruleFrozen,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not save the wallet rules.");
      return;
    }
    toast.success("Wallet rules saved.");
    setManaged(null);
    await load();
  };

  const submitReview = async () => {
    if (!reviewing) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_review_recharge", {
      p_request_id: reviewing.request.id,
      p_approve: reviewing.approve,
      p_notes: reviewNote.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not review this request.");
      return;
    }
    toast.success(reviewing.approve ? "Recharge approved and added to the wallet." : "Recharge request rejected.");
    setReviewing(null);
    setReviewNote("");
    await load();
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground py-8 text-center">Loading wallets...</p>;
  }

  const visibleWallets = onlyLow ? wallets.filter((w) => acceptBlockReason(w, settings) !== null) : wallets;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Recharge requests</CardTitle>
          <CardDescription>Check the payment in your bank or UPI app before approving.</CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground">No requests waiting.</p>
          ) : (
            <div className="divide-y">
              {requests.map((request) => (
                <div key={request.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium truncate">
                      {request.business_name} · {formatRupees(request.amount)}
                    </p>
                    <p className="text-muted-foreground truncate">
                      UTR {request.reference} · {formatDate(request.created_at)}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" onClick={() => { setReviewNote(""); setReviewing({ request, approve: true }); }}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { setReviewNote(""); setReviewing({ request, approve: false }); }}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <AdminPayouts wallets={wallets} settings={settings} onChanged={() => void load()} />

      <AdminRefunds />

      <Card>
        <CardHeader>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <CardTitle>Provider wallets</CardTitle>
              <CardDescription>Give credit, adjust a balance or set rules for one provider.</CardDescription>
            </div>
            <label className="flex items-center gap-2 text-sm shrink-0">
              <Switch checked={onlyLow} onCheckedChange={setOnlyLow} />
              Blocked only
            </label>
          </div>
        </CardHeader>
        <CardContent>
          {visibleWallets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No wallets to show.</p>
          ) : (
            <div className="divide-y">
              {visibleWallets.map((wallet) => {
                const blocked = acceptBlockReason(wallet, settings) !== null;
                return (
                  <div key={wallet.provider_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                    <div className="min-w-0 text-sm">
                      <p className="font-medium truncate">{wallet.business_name}</p>
                      <p className="text-muted-foreground">
                        Balance {formatRupees(wallet.balance)} · Minimum {formatRupees(effectiveMinBalance(wallet, settings))}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        variant="outline"
                        className={blocked ? "bg-status-cancelled-bg text-status-cancelled" : "bg-status-completed-bg text-status-completed"}
                      >
                        {wallet.status === "frozen" ? "On hold" : blocked ? "Low balance" : "Can accept jobs"}
                      </Badge>
                      <Button size="sm" variant="outline" onClick={() => void openManage(wallet)}>
                        Manage
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Wallet settings</CardTitle>
          <CardDescription>These apply to every provider unless a provider has their own minimum.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ws-min">Minimum balance to accept jobs (₹)</Label>
              <Input id="ws-min" type="number" min={0} value={settingsForm.min_balance}
                onChange={(e) => setSettingsForm((f) => ({ ...f, min_balance: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ws-commission">Suggested commission per job (₹)</Label>
              <Input id="ws-commission" type="number" min={0} value={settingsForm.default_commission}
                onChange={(e) => setSettingsForm((f) => ({ ...f, default_commission: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ws-upi">UPI ID for recharge payments</Label>
              <Input id="ws-upi" value={settingsForm.upi} placeholder="Shown to providers when they recharge"
                onChange={(e) => setSettingsForm((f) => ({ ...f, upi: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ws-payee">Payee name</Label>
              <Input id="ws-payee" value={settingsForm.payee}
                onChange={(e) => setSettingsForm((f) => ({ ...f, payee: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3">
            <div className="min-w-0">
              <Label htmlFor="ws-demo">Demo online payments</Label>
              <p className="text-sm text-muted-foreground">
                Customers can pay online without real money, for testing. Turn this off before going live.
              </p>
            </div>
            <Switch id="ws-demo" checked={settingsForm.demo}
              onCheckedChange={(checked) => setSettingsForm((f) => ({ ...f, demo: checked }))} />
          </div>
          <Button onClick={saveSettings} disabled={savingSettings}>
            {savingSettings ? "Saving..." : "Save settings"}
          </Button>
        </CardContent>
      </Card>

      <Dialog open={managed !== null} onOpenChange={(open) => { if (!open) setManaged(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{managed?.business_name}</DialogTitle>
            <DialogDescription>
              Balance {formatRupees(managed?.balance ?? 0)} · Minimum {formatRupees(effectiveMinBalance(managed, settings))}
            </DialogDescription>
          </DialogHeader>
          <Tabs defaultValue="adjust">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="adjust">Credit / Debit</TabsTrigger>
              <TabsTrigger value="rules">Rules</TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            <TabsContent value="adjust" className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={adjustType} onValueChange={(v) => setAdjustType(v === "admin_debit" ? "admin_debit" : "admin_credit")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin_credit">Give credit (add money)</SelectItem>
                    <SelectItem value="admin_debit">Deduct (remove money)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adj-amount">Amount (₹)</Label>
                <Input id="adj-amount" type="number" min={1} value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adj-ref">Reference / UTR (optional)</Label>
                <Input id="adj-ref" value={adjustReference} onChange={(e) => setAdjustReference(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adj-reason">Reason</Label>
                <Textarea id="adj-reason" rows={2} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} />
              </div>
              <Button onClick={submitAdjust} disabled={busy} className="w-full">
                {busy ? "Saving..." : adjustType === "admin_credit" ? "Add credit" : "Deduct amount"}
              </Button>
            </TabsContent>

            <TabsContent value="rules" className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor="rule-min">Minimum balance for this provider (₹)</Label>
                <Input id="rule-min" type="number" min={0} value={ruleMin}
                  placeholder={`Empty = general minimum (${formatRupees(settings?.min_balance ?? 0)})`}
                  onChange={(e) => setRuleMin(e.target.value)} />
              </div>
              <label className="flex items-center justify-between gap-3 text-sm">
                <span>Put wallet on hold (provider cannot accept new jobs)</span>
                <Switch checked={ruleFrozen} onCheckedChange={setRuleFrozen} />
              </label>
              <Button onClick={submitRules} disabled={busy} className="w-full">
                {busy ? "Saving..." : "Save rules"}
              </Button>
            </TabsContent>

            <TabsContent value="history" className="pt-2">
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No wallet activity yet.</p>
              ) : (
                <div className="divide-y">
                  {history.map((entry) => (
                    <div key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2 text-sm">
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
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={reviewing !== null} onOpenChange={(open) => { if (!open) setReviewing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{reviewing?.approve ? "Approve recharge" : "Reject recharge"}</DialogTitle>
            <DialogDescription>
              {reviewing
                ? `${reviewing.request.business_name} · ${formatRupees(reviewing.request.amount)} · UTR ${reviewing.request.reference}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={2}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Note for the provider (optional)"
            aria-label="Note for the provider"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={submitReview} disabled={busy}>
              {busy ? "Saving..." : reviewing?.approve ? "Approve and add to wallet" : "Reject request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
