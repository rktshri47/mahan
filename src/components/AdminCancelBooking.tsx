import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AdminCancelBookingProps {
  bookingId: string;
  bookingReference: string;
  onCancelled: () => void;
}

/** Cancels a booking from Mangal Hands' side; whatever the customer paid is refunded in full. */
export function AdminCancelBooking({ bookingId, bookingReference, onCancelled }: AdminCancelBookingProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [toCredit, setToCredit] = useState(false);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    if (reason.trim().length < 3) {
      toast.error("Please write a reason for cancelling.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_cancel_booking", {
      p_booking_id: bookingId,
      p_reason: reason.trim(),
      p_to_credit: toCredit,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not cancel the booking.");
      return;
    }
    toast.success("Booking cancelled. Any payment is now waiting in Refund requests.");
    setOpen(false);
    onCancelled();
  };

  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        className="mt-1 h-auto px-0 py-1 text-status-cancelled"
        onClick={() => { setReason(""); setToCredit(false); setOpen(true); }}
      >
        Cancel booking
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel booking {bookingReference}?</DialogTitle>
            <DialogDescription>
              Whatever the customer has paid is refunded in full. The refund waits in Wallets & Credits until you close it.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={`admin-cancel-${bookingId}`}>Reason (shown to the customer)</Label>
              <Textarea id={`admin-cancel-${bookingId}`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id={`admin-credit-${bookingId}`} checked={toCredit} onCheckedChange={(checked) => setToCredit(checked === true)} />
              <Label htmlFor={`admin-credit-${bookingId}`} className="font-normal">
                Customer prefers Mangal Hands Credit instead of a bank refund
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>Keep booking</Button>
            <Button variant="destructive" onClick={() => void cancel()} disabled={busy}>
              {busy ? "Cancelling..." : "Cancel booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
