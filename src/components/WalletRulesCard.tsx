import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const walletRulesKey = ["wallet-settings", "rules"];

export function WalletRulesCard() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: walletRulesKey,
    queryFn: async () => {
      const { data: row, error } = await supabase
        .from("wallet_settings")
        .select("min_balance, default_commission, recharge_upi_id, recharge_payee_name, demo_payments_enabled")
        .maybeSingle();
      if (error) throw error;
      return row;
    },
  });
  const [form, setForm] = useState({ min_balance: "", default_commission: "", upi: "", payee: "", demo: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setForm({
      min_balance: String(data.min_balance),
      default_commission: String(data.default_commission),
      upi: data.recharge_upi_id ?? "",
      payee: data.recharge_payee_name ?? "",
      demo: data.demo_payments_enabled,
    });
  }, [data]);

  const save = async () => {
    const minBalance = Number(form.min_balance);
    const defaultCommission = Number(form.default_commission);
    if (!Number.isFinite(minBalance) || minBalance < 0 || !Number.isFinite(defaultCommission) || defaultCommission < 0) {
      toast.error("Enter amounts of zero or more.");
      return;
    }
    setSaving(true);
    const { data: saved, error } = await supabase
      .from("wallet_settings")
      .update({
        min_balance: minBalance,
        default_commission: defaultCommission,
        recharge_upi_id: form.upi.trim() || null,
        recharge_payee_name: form.payee.trim() || null,
        demo_payments_enabled: form.demo,
      })
      .eq("id", true)
      .select("id");
    setSaving(false);
    if (error || !saved || saved.length === 0) {
      toast.error("Could not save the wallet rules.");
      return;
    }
    toast.success("Wallet rules saved.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: walletRulesKey }),
      queryClient.invalidateQueries({ queryKey: ["activity-record"] }),
    ]);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Wallet and payment rules</CardTitle>
        <CardDescription>These apply to every provider unless a provider has their own minimum.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ws-min">Minimum balance to accept jobs (₹)</Label>
            <Input id="ws-min" type="number" min={0} value={form.min_balance}
              onChange={(e) => setForm((f) => ({ ...f, min_balance: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ws-commission">Suggested commission per job (₹)</Label>
            <Input id="ws-commission" type="number" min={0} value={form.default_commission}
              onChange={(e) => setForm((f) => ({ ...f, default_commission: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ws-upi">UPI ID for recharge payments</Label>
            <Input id="ws-upi" value={form.upi} placeholder="Shown to providers when they recharge"
              onChange={(e) => setForm((f) => ({ ...f, upi: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ws-payee">Payee name</Label>
            <Input id="ws-payee" value={form.payee} onChange={(e) => setForm((f) => ({ ...f, payee: e.target.value }))} />
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border p-3">
          <div className="min-w-0">
            <Label htmlFor="ws-demo">Demo online payments</Label>
            <p className="text-sm text-muted-foreground">
              Customers can pay online without real money, for testing. Turn this off before going live.
            </p>
          </div>
          <Switch id="ws-demo" checked={form.demo} onCheckedChange={(checked) => setForm((f) => ({ ...f, demo: checked }))} />
        </div>
        <Button onClick={save} disabled={saving || !data}>
          {saving ? "Saving..." : "Save rules"}
        </Button>
      </CardContent>
    </Card>
  );
}
