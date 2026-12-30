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
  /** The job amount the customer pays, when the admin has set one. */
  jobAmount: number | null;
  /** The advance the customer is asked to pay before the job, when set. */
  advanceAmount: number | null;
  /** False once the job is completed or already paid online. */
  amountEditable: boolean;
  /** Suggested amount from the wallet settings, used when no commission is set yet. */
  defaultCommission: number;
  onSaved: () => void;
}

export function BookingCommissionControl({
  bookingId,
  bookingReference,
  commissionAmount,
  commissionStatus,
  jobAmount,
  advanceAmount,
  amountEditable,
  defaultCommission,
  onSaved,
}: BookingCommissionControlProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [job, setJob] = useState("");
  const [advance, setAdvance] = useState("");
  const [busy, setBusy] = useState(false);

  const charged = commissionStatus === "deducted" || commissionStatus === "refunded";
  const commissionLabel =
    commissionStatus === "waived"
      ? "Waived"
      : commissionAmount != null
        ? `${formatRupees(commissionAmount)}${commissionStatus === "deducted" ? " · charged" : ""}`
        : "Set";
  const label = (
    <span className="text-left leading-tight">
      <span className="block">Job {jobAmount != null ? formatRupees(jobAmount) : "not set"}</span>
      <span className="block text-xs text-muted-foreground">Commission {commissionLabel.toLowerCase()}</span>
    </span>
  );

  if (charged && !amountEditable) {
    return <span className="text-sm">{label}</span>;
  }

  const saveJobAmount = async (): Promise<boolean> => {
    if (!amountEditable) return true;
    if (job.trim() !== "" && Number(job) !== jobAmount) {
      const value = Number(job);
      if (!Number.isFinite(value) || value <= 0) {
        toast.error("Enter a job amount of more than zero.");
        return false;
      }
      const { error } = await supabase.rpc("admin_set_booking_amount", { p_booking_id: bookingId, p_amount: value });
      if (error) {
        toast.error(error.message || "Could not save the job amount.");
        return false;
      }
    }
    const advanceValue = advance.trim() === "" ? 0 : Number(advance);
    if (advanceValue !== (advanceAmount ?? 0)) {
      if (!Number.isFinite(advanceValue) || advanceValue < 0) {
        toast.error("Enter an advance of zero or more.");
        return false;
      }
      const { error } = await supabase.rpc("admin_set_booking_advance", { p_booking_id: bookingId, p_amount: advanceValue });
      if (error) {
        toast.error(error.message || "Could not save the advance.");
        return false;
      }
    }
    return true;
  };

  const save = async (waive: boolean) => {
    if (charged) {
      setBusy(true);
      const saved = await saveJobAmount();
      setBusy(false);
      if (saved) {
        toast.success("Job amount saved.");
        setOpen(false);
        onSaved();
      }
      return;
    }
    const value = waive ? 0 : Number(amount);
    if (!waive && (amount.trim() === "" || !Number.isFinite(value) || value < 0)) {
      toast.error("Enter a commission of zero or more.");
      return;
    }
    setBusy(true);
    if (!(await saveJobAmount())) {
      setBusy(false);
      return;
    }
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
        className="h-auto py-1.5"
        onClick={() => {
          setJob(jobAmount != null ? String(jobAmount) : "");
          setAdvance(advanceAmount != null ? String(advanceAmount) : "");
          setAmount(String(commissionAmount ?? defaultCommission));
          setOpen(true);
        }}
      >
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Amount and commission for {bookingReference}</DialogTitle>
            <DialogDescription>
              The customer pays the job amount. The commission is charged to the provider's wallet when the job is completed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={`job-amount-${bookingId}`}>Job amount (₹)</Label>
              <Input
                id={`job-amount-${bookingId}`}
                type="number"
                min={1}
                value={job}
                disabled={!amountEditable}
                onChange={(e) => setJob(e.target.value)}
              />
              {!amountEditable && (
                <p className="text-xs text-muted-foreground">Fixed once the job is completed or paid online.</p>
              )}
            </div>
            {amountEditable && (
              <div className="space-y-2">
                <Label htmlFor={`advance-${bookingId}`}>Advance to collect before the job (₹, optional)</Label>
                <Input
                  id={`advance-${bookingId}`}
                  type="number"
                  min={0}
                  value={advance}
                  onChange={(e) => setAdvance(e.target.value)}
                />
              </div>
            )}
            {!charged && (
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
            )}
          </div>
          <DialogFooter>
            {!charged && (
              <Button variant="outline" onClick={() => void save(true)} disabled={busy}>
                Waive commission
              </Button>
            )}
            <Button onClick={() => void save(false)} disabled={busy}>
              {busy ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
