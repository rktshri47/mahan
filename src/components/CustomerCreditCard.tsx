import { useState } from "react";
import { ChevronDown, ChevronUp, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatRupees } from "@/lib/wallet";
import { customerCreditLabel } from "@/lib/refunds";

interface CreditEntry {
  id: string;
  entry_type: string;
  amount: number;
  reference: string | null;
  notes: string | null;
  created_at: string;
}

interface CustomerCreditCardProps {
  userId: string;
  balance: number;
}

/** The customer's Mangal Hands Credit: balance and recent history. */
export function CustomerCreditCard({ userId, balance }: CustomerCreditCardProps) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<CreditEntry[] | null>(null);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    const { data } = await supabase
      .from("customer_wallet_ledger")
      .select("id, entry_type, amount, reference, notes, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(20);
    setEntries(data ?? []);
  };

  return (
    <Card className="shadow-card border-0 bg-card-gradient mb-8">
      <CardContent className="pt-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">Mangal Hands Credit</p>
              <p className="text-2xl font-bold text-foreground">{formatRupees(balance)}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="shrink-0 text-primary" onClick={() => void toggle()}>
            History
            {open ? <ChevronUp className="ml-1 h-4 w-4" /> : <ChevronDown className="ml-1 h-4 w-4" />}
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Use it to pay for any booking. It never expires.</p>
        {open && (
          <div className="mt-4 divide-y border-t">
            {entries === null ? (
              <p className="py-3 text-sm text-muted-foreground">Loading...</p>
            ) : entries.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">No credit activity yet.</p>
            ) : (
              entries.map((entry) => (
                <div key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium truncate">
                      {customerCreditLabel(entry.entry_type)}{entry.reference ? ` · ${entry.reference}` : ""}
                    </p>
                    <p className="text-muted-foreground">
                      {new Date(entry.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <p className={`shrink-0 font-semibold ${entry.amount < 0 ? "text-status-cancelled" : "text-status-completed"}`}>
                    {entry.amount > 0 ? "+" : ""}{formatRupees(entry.amount)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
