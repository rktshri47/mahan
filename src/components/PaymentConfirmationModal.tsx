import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { IndianRupee, CreditCard, Banknote } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { formatRupees, isPaidOnline, onlineJobWalletCredit } from "@/lib/wallet";
import { amountPaidAhead, amountStillDue } from "@/lib/refunds";

interface Booking {
  id: string;
  booking_reference: string;
  customer_name: string;
  service_type: string;
  payment_method?: string | null;
  total_amount?: number | null;
  advance_amount?: number | null;
  advance_paid_at?: string | null;
  payment_status?: string | null;
  commission_amount?: number | null;
  commission_status?: string | null;
}

interface PaymentConfirmationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: Booking | null;
  onConfirmPayment: (bookingId: string) => Promise<void>;
}

const PaymentConfirmationModal: React.FC<PaymentConfirmationModalProps> = ({
  open,
  onOpenChange,
  booking,
  onConfirmPayment,
}) => {
  const [paymentReceived, setPaymentReceived] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleConfirm = async () => {
    if (!booking) return;
    
    if (!paymentReceived) {
      toast({
        title: "Payment confirmation required",
        description: "Please confirm you have received the payment before completing the job.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmPayment(booking.id);
      onOpenChange(false);
      setPaymentReceived(false);
      toast({
        title: "Job completed successfully",
        description: "Payment confirmed and job marked as complete.",
      });
    } catch (error) {
      console.error('Error confirming payment:', error);
      toast({
        title: "Error",
        description: "Failed to complete the job. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'cash_on_delivery':
        return <Banknote className="w-5 h-5 text-green-600" />;
      case 'credit_card':
        return <CreditCard className="w-5 h-5 text-blue-600" />;
      default:
        return <IndianRupee className="w-5 h-5 text-gray-600" />;
    }
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash_on_delivery':
        return 'Cash on Delivery';
      case 'credit_card':
        return 'Credit Card';
      case 'bank_transfer':
        return 'Bank Transfer';
      case 'online':
        return 'Online payment';
      default:
        return 'Unknown';
    }
  };

  if (!booking) return null;

  const paidOnline = isPaidOnline(booking.payment_method, booking.payment_status);
  const walletCredit = onlineJobWalletCredit(booking.total_amount ?? 0, booking.commission_amount ?? null, booking.commission_status ?? null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IndianRupee className="w-5 h-5" />
            Confirm Payment & Complete Job
          </DialogTitle>
          <DialogDescription>
            {paidOnline
              ? 'The customer has paid online. Confirm the work is finished to complete this job.'
              : 'Confirm that you have received payment from the customer before marking this job as complete.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Booking Details */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-medium">Job Reference:</span>
              <Badge variant="outline">{booking.booking_reference}</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Customer:</span>
              <span className="text-sm">{booking.customer_name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Service:</span>
              <span className="text-sm">{booking.service_type}</span>
            </div>
          </div>

          {/* Payment Details */}
          <div className="border rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">Payment Method:</span>
              <div className="flex items-center gap-2">
                {getPaymentMethodIcon(booking.payment_method || 'cash_on_delivery')}
                <span className="text-sm">{getPaymentMethodLabel(booking.payment_method || 'cash_on_delivery')}</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="font-medium">Total Amount:</span>
              <span className="text-lg font-bold text-primary">
                ₹{booking.total_amount?.toFixed(2) || '0.00'}
              </span>
            </div>
          </div>

          {/* Payment Confirmation */}
          <div className="border rounded-lg p-4 bg-amber-50 border-amber-200">
            <div className="flex items-start space-x-3">
              <Checkbox
                id="payment-received"
                checked={paymentReceived}
                onCheckedChange={(checked) => setPaymentReceived(checked as boolean)}
                className="mt-1"
              />
              <div className="grid gap-1.5 leading-none">
                <label
                  htmlFor="payment-received"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  {paidOnline
                    ? "I confirm the work is finished"
                    : "I have received the payment from the customer"
                  }
                </label>
                <p className="text-xs text-muted-foreground">
                  {paidOnline
                    ? 'Do not collect cash for this job.'
                    : 'By checking this box, you confirm that the payment transaction is complete.'}
                </p>
              </div>
            </div>
          </div>

          {paidOnline && (
            <div className="bg-muted rounded-lg p-3">
              <p className="text-sm text-foreground">
                <strong>Paid online:</strong> {formatRupees(walletCredit)} will be added to your wallet
                {walletCredit !== (booking.total_amount ?? 0) ? ' after the commission' : ''}.
              </p>
            </div>
          )}

          {!paidOnline && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <strong>Cash on Delivery:</strong> Please ensure you have counted and verified the exact amount 
                ({formatRupees(amountStillDue(booking))}) before confirming completion.
                {amountPaidAhead(booking) > 0 &&
                  ` The customer already paid an advance of ${formatRupees(amountPaidAhead(booking))}; it is added to your wallet.`}
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!paymentReceived || isSubmitting}
            className="bg-green-600 hover:bg-green-700"
          >
            {isSubmitting ? 'Completing...' : 'Complete Job'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentConfirmationModal;