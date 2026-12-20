import { CreditCard, IndianRupee, Clock, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface PaymentDetailsProps {
  booking: {
    total_amount?: number | null;
    payment_status?: string | null;
    payment_method?: string | null;
  };
  subService?: null | undefined | {
    price_range: string;
  };
}

export function PaymentDetails({ booking, subService }: PaymentDetailsProps) {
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
        {booking.payment_status === 'pending' && booking.payment_method !== 'cash_on_delivery' && (
          <div className="pt-2">
            <Button size="sm" className="w-full">
              Complete Payment
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}