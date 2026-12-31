import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTION_LABELS, describeChanges, isLargeAmount, largeAmountLimitQuery, staffRoleLabel } from "@/lib/staff";
import { formatRupees } from "@/lib/wallet";

const SECTIONS = [
  "Staff", "Settings", "Providers", "Bookings", "Wallets", "Payouts", "Refunds", "Customer Credit",
  "Services", "Service Charges", "Users",
];
const PAGE_SIZE = 30;

const formatWhen = (value: string) =>
  new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function ActivityRecord() {
  const [section, setSection] = useState("all");
  const [shown, setShown] = useState(PAGE_SIZE);
  const { data: limit } = useQuery(largeAmountLimitQuery);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["activity-record", section, shown],
    queryFn: async () => {
      let query = supabase
        .from("activity_log")
        .select("id, actor_name, actor_role, section, action, entity_label, details, amount, created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(shown + 1);
      if (section !== "all") query = query.eq("section", section);
      const { data: rows, error } = await query;
      if (error) throw error;
      return rows ?? [];
    },
    placeholderData: keepPreviousData,
  });
  const rows = (data ?? []).slice(0, shown);
  const hasMore = (data ?? []).length > shown;

  return (
    <Card>
      <CardHeader>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0">
            <CardTitle>Activity Record</CardTitle>
            <CardDescription>Who did what, and when. Entries cannot be changed or removed.</CardDescription>
          </div>
          <Select value={section} onValueChange={(value) => { setSection(value); setShown(PAGE_SIZE); }}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Filter by area">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everything</SelectItem>
              {SECTIONS.map((name) => (
                <SelectItem key={name} value={name}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && <p className="text-sm text-muted-foreground">Loading activity…</p>}
        {isError && <p className="text-sm text-destructive">Could not load the Activity Record.</p>}
        {!isLoading && !isError && rows.length === 0 && (
          <p className="text-sm text-muted-foreground">Nothing recorded yet. Staff actions from now on will appear here.</p>
        )}
        {rows.map((row) => {
          const lines = describeChanges(row.details, row.action);
          return (
            <div key={row.id} className="rounded-lg border border-border px-3 py-2.5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="font-medium wrap-break-word">
                    {ACTION_LABELS[row.action] ?? row.action}: {row.entity_label ?? row.section}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {row.actor_name ?? "Unknown"} · {staffRoleLabel(row.actor_role)} · {formatWhen(row.created_at)}
                  </p>
                </div>
                <Badge variant="outline" className="shrink-0">{row.section}</Badge>
              </div>
              {lines.length > 0 && (
                <ul className="mt-2 space-y-0.5 text-sm text-muted-foreground">
                  {lines.map((line) => (
                    <li key={line} className="wrap-break-word">{line}</li>
                  ))}
                </ul>
              )}
              {isLargeAmount(row.amount, limit) && row.amount != null && (
                <Badge variant="destructive" className="mt-2">Large amount · {formatRupees(Math.abs(row.amount))}</Badge>
              )}
            </div>
          );
        })}
        {hasMore && (
          <Button variant="outline" onClick={() => setShown((count) => count + PAGE_SIZE)}>
            Show older entries
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
