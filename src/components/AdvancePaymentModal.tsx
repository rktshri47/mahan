import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CreditCard, Wallet } from "lucide-react";

interface AdvancePaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  advancePaymentId: string;
  amount: number;
  bookingId: string;
  onPaymentComplete: () => void;
}

export function AdvancePaymentModal({
  open,
  onOpenChange,
  advancePaymentId,
  amount,
  bookingId,
  onPaymentComplete,
}: AdvancePaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<"online" | "upi">("online");
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      // Update advance payment record
      const { error: advanceError } = await supabase
        .from("booking_advance_payments")
        .update({
          payment_status: "completed",
          paid_at: new Date().toISOString(),
          payment_method: paymentMethod,
          transaction_id: `ADV-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        })
        .eq("id", advancePaymentId);

      if (advanceError) throw advanceError;

      // Update booking
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({
          advance_paid_at: new Date().toISOString(),
          status: "confirmed",
        })
        .eq("id", bookingId);

      if (bookingError) throw bookingError;

      toast.success("Advance payment completed successfully!");
      onPaymentComplete();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error processing advance payment:", error);
      toast.error(error.message || "Failed to process payment");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pay Advance Amount</DialogTitle>
          <DialogDescription>
            Complete the advance payment to confirm your booking
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="p-4 bg-primary/10 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Advance Amount</p>
            <p className="text-3xl font-bold">₹{amount}</p>
          </div>

          <div>
            <Label className="mb-3 block">Select Payment Method</Label>
            <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
              <div className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-muted">
                <RadioGroupItem value="online" id="online" />
                <Label htmlFor="online" className="flex items-center gap-2 cursor-pointer flex-1">
                  <CreditCard className="h-4 w-4" />
                  <span>Credit/Debit Card</span>
                </Label>
              </div>
              <div className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-muted">
                <RadioGroupItem value="upi" id="upi" />
                <Label htmlFor="upi" className="flex items-center gap-2 cursor-pointer flex-1">
                  <Wallet className="h-4 w-4" />
                  <span>UPI Payment</span>
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="text-sm text-muted-foreground p-3 bg-muted rounded-lg">
            <p className="font-medium mb-1">Payment Terms:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Advance payment is non-refundable</li>
              <li>Balance will be paid after service completion</li>
              <li>Receipt will be sent via email</li>
            </ul>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button
              onClick={handlePayment}
              disabled={isProcessing}
              className="flex-1"
            >
              {isProcessing ? "Processing..." : `Pay ₹${amount}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
