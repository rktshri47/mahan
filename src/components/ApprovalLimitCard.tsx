import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { largeAmountLimitQuery } from "@/lib/staff";

export function ApprovalLimitCard() {
  const queryClient = useQueryClient();
  const { data: limit } = useQuery(largeAmountLimitQuery);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (limit != null) setValue(String(limit));
  }, [limit]);

  const save = async () => {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an amount above zero.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.rpc("set_large_amount_limit", { p_amount: amount });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Large-amount limit saved.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: largeAmountLimitQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: ["activity-record"] }),
    ]);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Large-amount limit</CardTitle>
        <CardDescription>
          Refunds, manual credits and payouts above this amount are for the Super Admin to approve. For now they are
          marked “Large amount” in the Activity Record; the approval step is added with the Finance role.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,16rem)_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="large-limit">Limit (₹)</Label>
            <Input id="large-limit" type="number" min={1} value={value} onChange={(e) => setValue(e.target.value)} />
          </div>
          <Button onClick={save} disabled={saving || limit == null || Number(value) === limit}>
            {saving ? "Saving..." : "Save limit"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
