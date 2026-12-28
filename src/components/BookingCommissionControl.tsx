import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatRupees } from "@/lib/wallet";

interface BookingCommissionControlProps {
  bookingId: string;
  bookingReference: string;
  commissionAmount: number | null;
  commissionStatus: string;
  /** Suggested amount from the wallet settings, used when no commission is set yet. */
  defaultCommission: number;
  onSaved: () => void;
}

export function BookingCommissionControl({
  bookingId,
  bookingReference,
  commissionAmount,
  commissionStatus,
  defaultCommission,
  onSaved,
}: BookingCommissionControlProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const charged = commissionStatus === "deducted" || commissionStatus === "refunded";
  const label =
    commissionStatus === "waived"
      ? "Waived"
      : commissionAmount != null
        ? `${formatRupees(commissionAmount)}${commissionStatus === "deducted" ? " · charged" : ""}`
        : "Set";

  if (charged) {
    return <span className="text-sm text-muted-foreground">{label}</span>;
  }

  const save = async (waive: boolean) => {
    const value = waive ? 0 : Number(amount);
    if (!waive && (amount.trim() === "" || !Number.isFinite(value) || value < 0)) {
      toast.error("Enter a commission of zero or more.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("admin_set_booking_commission", {
      p_booking_id: bookingId,
      p_amount: value,
      p_waive: waive,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not save the commission.");
      return;
    }
    toast.success(
      data === "deducted"
        ? "Commission saved and deducted from the provider's wallet."
        : waive
          ? "Commission waived for this booking."
          : "Commission saved. It is charged when the job is completed.",
    );
    setOpen(false);
    onSaved();
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setAmount(String(commissionAmount ?? defaultCommission));
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Commission for {bookingReference}</DialogTitle>
            <DialogDescription>
              Charged to the provider's wallet when a cash job is completed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`commission-${bookingId}`}>Commission (₹)</Label>
            <Input
              id={`commission-${bookingId}`}
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => void save(true)} disabled={busy}>
              Waive commission
            </Button>
            <Button onClick={() => void save(false)} disabled={busy}>
              {busy ? "Saving..." : "Save commission"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
