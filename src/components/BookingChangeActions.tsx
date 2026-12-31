import { useState } from "react";
import { CalendarClock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { timeSlots } from "@/components/booking/TimeSlotPicker";
import { formatRupees } from "@/lib/wallet";
import { amountPaidAhead, canCustomerChange, isLateCancellation } from "@/lib/refunds";

export interface PendingReschedule {
  new_date: string;
  new_time: string;
}

interface BookingChangeActionsProps {
  booking: {
    id: string;
    booking_reference: string;
    status: string;
    booking_date: string;
    booking_time: string;
    total_amount?: number | null;
    advance_amount?: number | null;
    advance_paid_at?: string | null;
    payment_method?: string | null;
    payment_status?: string | null;
  };
  pendingReschedule: PendingReschedule | null;
  onChanged: () => void;
}

const formatDay = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Reschedule and Cancel for a booking whose work has not started. */
export function BookingChangeActions({ booking, pendingReschedule, onChanged }: BookingChangeActionsProps) {
  const [dialog, setDialog] = useState<"cancel" | "reschedule" | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [refundTo, setRefundTo] = useState<"credit" | "original">("credit");
  const [late, setLate] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [note, setNote] = useState("");

  if (!canCustomerChange(booking.status)) return null;

  const paid = amountPaidAhead(booking);

  const openCancel = () => {
    setReason("");
    setRefundTo("credit");
    setLate(isLateCancellation(booking.status, booking.booking_date, booking.booking_time, new Date()));
    setDialog("cancel");
  };

  const openReschedule = () => {
    setNewDate("");
    setNewTime("");
    setNote("");
    setDialog("reschedule");
  };

  const cancel = async () => {
    if (reason.trim().length < 3) {
      toast.error("Please tell us why you are cancelling.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("customer_cancel_booking", {
      p_booking_id: booking.id,
      p_reason: reason.trim(),
      p_to_credit: refundTo === "credit",
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not cancel the booking.");
      return;
    }
    toast.success(paid > 0 ? "Booking cancelled. Your refund is being reviewed." : "Booking cancelled.");
    setDialog(null);
    onChanged();
  };

  const reschedule = async () => {
    if (!newDate || !newTime) {
      toast.error("Choose the new date and time.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("customer_request_reschedule", {
      p_booking_id: booking.id,
      p_date: newDate,
      p_time: newTime,
      p_note: note.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not send the request.");
      return;
    }
    toast.success("Reschedule request sent. We will confirm the new time.");
    setDialog(null);
    onChanged();
  };

  return (
    <>
      {pendingReschedule && (
        <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          Reschedule requested for {formatDay(pendingReschedule.new_date)}, {pendingReschedule.new_time} — waiting for confirmation.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" disabled={pendingReschedule !== null} onClick={openReschedule}>
          <CalendarClock className="w-4 h-4 mr-1" />
          Reschedule
        </Button>
        <Button variant="outline" size="sm" className="text-status-cancelled" onClick={openCancel}>
          <XCircle className="w-4 h-4 mr-1" />
          Cancel booking
        </Button>
      </div>

      <Dialog open={dialog === "cancel"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel booking {booking.booking_reference}?</DialogTitle>
            <DialogDescription>
              {paid === 0
                ? "Nothing has been paid for this booking, so there is nothing to refund."
                : late
                  ? `The provider has accepted and the booking is within 24 hours, so ${formatRupees(paid)} will be kept as Mangal Hands Credit for your next booking. You can ask for a reschedule instead.`
                  : `You will get back the full ${formatRupees(paid)} after our team reviews it.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {paid > 0 && !late && (
              <div className="space-y-2">
                <Label>Where should the refund go?</Label>
                <RadioGroup value={refundTo} onValueChange={(value) => setRefundTo(value === "original" ? "original" : "credit")}>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="credit" id={`refund-credit-${booking.id}`} />
                    <Label htmlFor={`refund-credit-${booking.id}`} className="font-normal">
                      Mangal Hands Credit — use it on your next booking
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="original" id={`refund-original-${booking.id}`} />
                    <Label htmlFor={`refund-original-${booking.id}`} className="font-normal">
                      Back to my original payment method
                    </Label>
                  </div>
                </RadioGroup>
                <p className="text-xs text-muted-foreground">Anything you paid with credit always returns to your credit.</p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor={`cancel-reason-${booking.id}`}>Reason</Label>
              <Textarea id={`cancel-reason-${booking.id}`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} disabled={busy}>Keep booking</Button>
            <Button variant="destructive" onClick={() => void cancel()} disabled={busy}>
              {busy ? "Cancelling..." : "Cancel booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "reschedule"} onOpenChange={(open) => { if (!open) setDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reschedule booking {booking.booking_reference}</DialogTitle>
            <DialogDescription>
              Now on {formatDay(booking.booking_date)}, {booking.booking_time}. We will confirm the new time with you.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={`new-date-${booking.id}`}>New date</Label>
              <Input
                id={`new-date-${booking.id}`}
                type="date"
                min={new Date().toLocaleDateString("en-CA")}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`new-time-${booking.id}`}>New time</Label>
              <Select value={newTime} onValueChange={setNewTime}>
                <SelectTrigger id={`new-time-${booking.id}`}>
                  <SelectValue placeholder="Choose a time" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((slot) => (
                    <SelectItem key={slot.value} value={slot.value}>{slot.value}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`reschedule-note-${booking.id}`}>Note (optional)</Label>
              <Textarea id={`reschedule-note-${booking.id}`} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)} disabled={busy}>Close</Button>
            <Button onClick={() => void reschedule()} disabled={busy}>
              {busy ? "Sending..." : "Send request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
