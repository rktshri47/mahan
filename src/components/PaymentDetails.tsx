import { useEffect, useState } from 'react';
import { CreditCard, IndianRupee, Clock, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { DemoPaymentModal } from '@/components/DemoPaymentModal';
import { formatRupees, isPaidOnline } from '@/lib/wallet';
import { amountPaidAhead, amountStillDue, splitPayment } from '@/lib/refunds';

interface PaymentDetailsProps {
  booking: {
    id?: string;
    status?: string;
    booking_reference?: string;
    total_amount?: number | null;
    advance_amount?: number | null;
    advance_paid_at?: string | null;
    payment_status?: string | null;
    payment_method?: string | null;
  };
  subService?: null | undefined | {
    price_range: string;
  };
  /** The customer's Mangal Hands Credit, usable for this payment. */
  creditBalance?: number;
  /** Called after the customer pays, so the list can reload. */
  onPaymentChanged?: () => void;
}

interface RefundRow {
  credit_amount: number;
  bank_amount: number;
  status: string;
  reference: string | null;
  admin_notes: string | null;
}

export function PaymentDetails({ booking, subService, creditBalance = 0, onPaymentChanged }: PaymentDetailsProps) {
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [useCredit, setUseCredit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refund, setRefund] = useState<RefundRow | null>(null);

  const paidOnline = isPaidOnline(booking.payment_method, booking.payment_status);
  const total = booking.total_amount ?? 0;
  const open = !!booking.id && booking.status !== 'completed' && booking.status !== 'cancelled';
  const paidAhead = amountPaidAhead(booking);
  const advanceDue = open && !paidOnline && !booking.advance_paid_at && (booking.advance_amount ?? 0) > 0 && total > 0;
  const kind = advanceDue ? 'advance' : 'booking';
  const due = advanceDue ? Math.min(booking.advance_amount ?? 0, total) : amountStillDue(booking);
  const payable = open && total > 0 && !paidOnline && booking.payment_status !== 'completed' && due > 0;
  const split = splitPayment(due, creditBalance, useCredit && creditBalance > 0);
  const refundId = booking.status === 'cancelled' ? booking.id : undefined;

  useEffect(() => {
    if (!payable) return;
    let active = true;
    void supabase.rpc('is_demo_payment_enabled').then(({ data }) => {
      if (active) setDemoEnabled(data === true);
    });
    return () => { active = false; };
  }, [payable]);

  useEffect(() => {
    if (!refundId) return;
    let active = true;
    void supabase
      .from('booking_refunds')
      .select('credit_amount, bank_amount, status, reference, admin_notes')
      .eq('booking_id', refundId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setRefund(data);
      });
    return () => { active = false; };
  }, [refundId, booking.payment_status]);

  const recordPayment = async () => {
    if (!booking.id) return;
    setBusy(true);
    const { error } = await supabase.rpc('customer_pay_booking', {
      p_booking_id: booking.id,
      p_kind: kind,
      p_use_credit: split.credit > 0,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || 'Could not record the payment. Please try again.');
      return;
    }
    toast.success(advanceDue ? 'Advance paid. Your booking is secured.' : 'Paid. Your provider no longer needs to collect cash.');
    setUseCredit(false);
    onPaymentChanged?.();
  };

  const startPayment = () => {
    if (split.online > 0) setPayOpen(true);
    else void recordPayment();
  };

  const getPaymentStatusColor = (status?: string) => {
    switch (status) {
      case 'completed':
      case 'refunded': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending':
      case 'refund_pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'failed':
      case 'refund_rejected': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPaymentStatusLabel = (status?: string) => {
    switch (status) {
      case 'refund_pending': return 'Refund in review';
      case 'refunded': return 'Refunded';
      case 'refund_rejected': return 'Refund not approved';
      case undefined: return 'Pending';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const getPaymentMethodDisplay = (method?: string) => {
    switch (method) {
      case 'cash_on_delivery': return 'Cash on Delivery';
      case 'card': return 'Credit/Debit Card';
      case 'upi': return 'UPI Payment';
      case 'online': return 'Online payment';
      default: return 'Cash on Delivery';
    }
  };

  const getPaymentIcon = (status?: string) => {
    switch (status) {
      case 'completed':
      case 'refunded': return <CheckCircle className="w-4 h-4" />;
      case 'pending':
      case 'refund_pending': return <Clock className="w-4 h-4" />;
      default: return <IndianRupee className="w-4 h-4" />;
    }
  };

  const refundParts = refund
    ? [
        refund.credit_amount > 0 ? `${formatRupees(refund.credit_amount)} to your Mangal Hands Credit` : null,
        refund.bank_amount > 0 ? `${formatRupees(refund.bank_amount)} to your original payment method` : null,
      ].filter((part): part is string => part !== null).join(' and ')
    : '';

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <CreditCard className="w-4 h-4" />
          Payment Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Amount */}
        <div className="flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Amount</span>
          <span className="font-semibold">
            {booking.total_amount 
              ? `₹${booking.total_amount}` 
              : subService?.price_range || 'Quote on request'
            }
          </span>
        </div>

        {open && !paidOnline && (booking.advance_amount ?? 0) > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Advance</span>
            <span className="font-medium">
              {formatRupees(booking.advance_amount ?? 0)} · {booking.advance_paid_at ? 'paid' : 'to pay'}
            </span>
          </div>
        )}

        {/* Payment Method */}
        <div className="flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Payment Method</span>
          <span className="font-medium">
            {getPaymentMethodDisplay(booking.payment_method ?? undefined)}
          </span>
        </div>

        {/* Payment Status */}
        <div className="flex justify-between items-center">
          <span className="text-sm text-muted-foreground">Status</span>
          <Badge 
            variant="outline" 
            className={`${getPaymentStatusColor(booking.payment_status ?? undefined)} flex items-center gap-1`}
          >
            {getPaymentIcon(booking.payment_status ?? undefined)}
            {getPaymentStatusLabel(booking.payment_status ?? undefined)}
          </Badge>
        </div>

        {/* Refund */}
        {refund && (
          <div className="bg-muted rounded-lg p-3 text-sm space-y-1">
            {refund.status === 'pending' && <p>Refund of {refundParts} is being reviewed by our team.</p>}
            {refund.status === 'refunded' && (
              <p>Refunded {refundParts}.{refund.reference ? ` Reference: ${refund.reference}` : ''}</p>
            )}
            {refund.status === 'rejected' && (
              <p className="text-status-cancelled">Refund not approved{refund.admin_notes ? `: ${refund.admin_notes}` : '.'}</p>
            )}
          </div>
        )}

        {/* Payment Instructions */}
        {open && booking.payment_method === 'cash_on_delivery' && booking.payment_status !== 'completed' && (
          <div className="bg-muted rounded-lg p-3">
            <p className="text-sm text-muted-foreground">
              {paidAhead > 0
                ? `Advance of ${formatRupees(paidAhead)} received. Pay the remaining ${formatRupees(amountStillDue(booking))} to the provider when the work is completed, or pay it now.`
                : '💰 Pay directly to the service provider when the work is completed.'}
            </p>
          </div>
        )}

        {/* Payment Actions */}
        {payable && (demoEnabled || creditBalance >= due) && (
          <div className="pt-2 space-y-3">
            {creditBalance > 0 && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`use-credit-${booking.id}`}
                  checked={useCredit}
                  onCheckedChange={(checked) => setUseCredit(checked === true)}
                />
                <Label htmlFor={`use-credit-${booking.id}`} className="text-sm font-normal">
                  Use Mangal Hands Credit ({formatRupees(Math.min(creditBalance, due))} of {formatRupees(creditBalance)})
                </Label>
              </div>
            )}
            {(demoEnabled || split.online === 0) && (
              <Button size="sm" className="w-full" disabled={busy} onClick={startPayment}>
                {busy
                  ? 'Paying...'
                  : split.online === 0
                    ? `Pay ${formatRupees(due)} with credit`
                    : split.credit > 0
                      ? `Pay ${formatRupees(split.online)} online + ${formatRupees(split.credit)} credit`
                      : `Pay ${advanceDue ? 'advance ' : ''}${formatRupees(due)} online`}
              </Button>
            )}
            {advanceDue && (
              <p className="text-xs text-muted-foreground text-center">
                Fully refundable if you cancel before the provider accepts or 24 hours before the booking. After that it is kept as Mangal Hands Credit for your next booking.
              </p>
            )}
            {split.online > 0 && demoEnabled && (
              <p className="text-xs text-muted-foreground text-center">Demo payment — no real money is charged.</p>
            )}
          </div>
        )}
        <DemoPaymentModal
          open={payOpen}
          onOpenChange={setPayOpen}
          amount={split.online}
          title={advanceDue ? 'Pay the advance' : 'Pay for your booking'}
          description={booking.booking_reference ? `Booking ${booking.booking_reference}` : 'Online payment'}
          onSuccess={() => void recordPayment()}
        />
      </CardContent>
    </Card>
  );
}
