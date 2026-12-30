import { useEffect, useState } from 'react';
import { CreditCard, IndianRupee, Clock, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { DemoPaymentModal } from '@/components/DemoPaymentModal';
import { isPaidOnline } from '@/lib/wallet';

interface PaymentDetailsProps {
  booking: {
    id?: string;
    status?: string;
    booking_reference?: string;
    total_amount?: number | null;
    payment_status?: string | null;
    payment_method?: string | null;
  };
  subService?: null | undefined | {
    price_range: string;
  };
  /** Called after the customer pays online, so the list can reload. */
  onPaymentChanged?: () => void;
}

export function PaymentDetails({ booking, subService, onPaymentChanged }: PaymentDetailsProps) {
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const paidOnline = isPaidOnline(booking.payment_method, booking.payment_status);
  const amount = booking.total_amount ?? 0;
  const payable =
    !!booking.id && amount > 0 && !paidOnline && booking.payment_status !== 'completed' &&
    booking.status !== 'completed' && booking.status !== 'cancelled';

  useEffect(() => {
    if (!payable) return;
    let active = true;
    void supabase.rpc('is_demo_payment_enabled').then(({ data }) => {
      if (active) setDemoEnabled(data === true);
    });
    return () => { active = false; };
  }, [payable]);

  const recordPayment = async () => {
    if (!booking.id) return;
    const { error } = await supabase.rpc('customer_pay_booking_demo', { p_booking_id: booking.id });
    if (error) {
      toast.error(error.message || 'Could not record the payment. Please try again.');
      return;
    }
    toast.success('Paid online. Your provider no longer needs to collect cash.');
    onPaymentChanged?.();
  };

  const getPaymentStatusColor = (status?: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'failed': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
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
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'pending': return <Clock className="w-4 h-4" />;
      default: return <IndianRupee className="w-4 h-4" />;
    }
  };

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
            {booking.payment_status ? 
              booking.payment_status.charAt(0).toUpperCase() + booking.payment_status.slice(1) 
              : 'Pending'
            }
          </Badge>
        </div>

        {/* Payment Instructions */}
        {booking.payment_method === 'cash_on_delivery' && booking.payment_status !== 'completed' && (
          <div className="bg-muted rounded-lg p-3 mt-4">
            <p className="text-sm text-muted-foreground">
              💰 Pay directly to the service provider when the work is completed.
            </p>
          </div>
        )}

        {/* Payment Actions */}
        {payable && demoEnabled && (
          <div className="pt-2 space-y-2">
            <Button size="sm" className="w-full" onClick={() => setPayOpen(true)}>
              Pay ₹{amount.toLocaleString('en-IN')} online
            </Button>
            <p className="text-xs text-muted-foreground text-center">Demo payment — no real money is charged.</p>
          </div>
        )}
        <DemoPaymentModal
          open={payOpen}
          onOpenChange={setPayOpen}
          amount={amount}
          title="Pay for your booking"
          description={booking.booking_reference ? `Booking ${booking.booking_reference}` : 'Online payment'}
          onSuccess={() => void recordPayment()}
        />
      </CardContent>
    </Card>
  );
}