import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Crown, Info, Sparkles, TrendingUp, CheckCircle2 } from 'lucide-react';
import { useRazorpayCheckout } from '@/hooks/useRazorpayCheckout';
import { Link } from '@/lib/router-compat';

interface BookingChargeStepProps {
  bookingCharge: number;
  serviceId: string;
  serviceName: string;
  isPro: boolean;
  totalSavings?: number;
  /** Called once the booking charge is confirmed as paid. */
  onPaymentSuccess: () => void | Promise<void>;
  onContinue?: () => void;
  providerName?: string;
}

export function BookingChargeStep({
  bookingCharge,
  serviceId,
  serviceName,
  isPro,
  totalSavings = 0,
  onPaymentSuccess,
  onContinue,
  providerName,
}: BookingChargeStepProps) {
  const { pay, busy } = useRazorpayCheckout();

  const handlePay = async () => {
    if (bookingCharge <= 0) {
      onContinue?.();
      return;
    }
    const paid = await pay({ purpose: 'booking_charge', serviceId }, `Booking charge for ${serviceName}`);
    if (paid) await onPaymentSuccess();
  };

  const handleContinue = () => {
    if (isPro && onContinue) {
      onContinue();
    }
  };

  if (isPro) {
    // Pro Member View - Show savings and benefits
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <div className="text-center">
          <Badge variant="outline" className="bg-accent text-accent-foreground border-accent mb-4 px-4 py-1">
            <Crown className="w-4 h-4 mr-2" />
            Pro Member Benefit
          </Badge>
          <h2 className="text-3xl font-heading font-bold text-foreground mb-2">
            Booking Charge - You're Saving Money!
          </h2>
          <p className="text-lg font-body text-muted-foreground">
            No booking charge for {serviceName}
          </p>
        </div>

        {/* Savings Display Card */}
        <Card className="shadow-card border-2 border-accent bg-linear-to-br from-accent-light to-primary-light">
          <CardContent className="pt-8 pb-8">
            <div className="text-center mb-6">
              <div className="flex items-center justify-center gap-4 mb-4">
                <div className="text-center">
                  <p className="text-sm font-body text-muted-foreground mb-1">Regular Price</p>
                  <div className="text-3xl font-heading font-bold text-muted-foreground line-through">
                    ₹{bookingCharge}
                  </div>
                </div>
                <div className="text-4xl font-bold text-accent">→</div>
                <div className="text-center">
                  <p className="text-sm font-body text-muted-foreground mb-1">Pro Price</p>
                  <div className="text-5xl font-heading font-bold text-accent">
                    ₹0
                  </div>
                </div>
              </div>
              
              <Badge variant="outline" className="bg-accent text-accent-foreground border-accent text-base px-4 py-1">
                <CheckCircle2 className="w-4 h-4 mr-2" />
                You're saving ₹{bookingCharge} on this booking!
              </Badge>
            </div>

            <Alert className="bg-background/80 border-accent mb-6">
              <Info className="h-4 w-4 text-accent" />
              <AlertDescription className="font-body text-sm">
                <strong className="text-foreground">No booking charge required!</strong> Your Pro membership covers this.
                Final payment will be collected after service completion (Cash/Online).
              </AlertDescription>
            </Alert>

            {/* Pro Benefits Summary */}
            <div className="bg-background/60 rounded-lg p-4 mb-6">
              <h4 className="font-heading font-semibold text-foreground mb-3 flex items-center gap-2">
                <Crown className="w-5 h-5 text-accent" />
                Your Pro Benefits
              </h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-body text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  No booking charges on any service
                </div>
                <div className="flex items-center gap-2 text-sm font-body text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  Priority customer support
                </div>
                <div className="flex items-center gap-2 text-sm font-body text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  Exclusive offers and discounts
                </div>
                <div className="flex items-center gap-2 text-sm font-body text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                  Final payment after service completion
                </div>
              </div>
            </div>

            {/* Total Savings Tracker */}
            {totalSavings > 0 && (
              <div className="bg-accent/10 rounded-lg p-4 border border-accent/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-accent" />
                    <span className="font-body text-sm text-muted-foreground">Total Saved with Pro</span>
                  </div>
                  <span className="text-2xl font-heading font-bold text-accent">₹{totalSavings}</span>
                </div>
              </div>
            )}

            {/* Provider Confirmation */}
            {providerName && (
              <div className="mb-4 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="text-sm text-green-800 dark:text-green-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Provider selected: <strong>{providerName}</strong></span>
                </p>
              </div>
            )}

            <Button
              onClick={handleContinue}
              size="lg"
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground mt-6"
            >
              Complete Booking ✓
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Non-Pro Member View - Pay booking charge
  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="text-center">
        <h2 className="text-3xl font-heading font-bold text-foreground mb-2">
          Secure Your Booking
        </h2>
        <p className="text-lg font-body text-muted-foreground">
          Pay booking charge to confirm your {serviceName} appointment
        </p>
      </div>

      {/* Booking Charge Card */}
      <Card className="shadow-card border-2 border-primary">
        <CardContent className="pt-8 pb-8">
          <div className="text-center mb-6">
            <p className="text-sm font-body text-muted-foreground mb-2">Booking Charge (Online Payment)</p>
            <div className="text-5xl font-heading font-bold text-primary mb-4">
              ₹{bookingCharge}
            </div>
            <Badge variant="outline" className="bg-primary-light text-primary border-primary">
              Pay Now to Secure Appointment
            </Badge>
          </div>

          <Alert className="bg-accent-light border-accent mb-6">
            <Info className="h-4 w-4 text-accent" />
            <AlertDescription className="font-body text-sm">
              <strong className="text-foreground">One-time booking charge.</strong> This secures your appointment and will be adjusted in your final bill.
              Final payment after service completion (Cash/Online).
            </AlertDescription>
          </Alert>

          <div className="space-y-3 mb-6 text-sm font-body text-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span>Secures your appointment instantly</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span>Adjusted in final bill after service</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span>Final payment after service completion</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span>Online payment required for confirmation</span>
            </div>
          </div>

          <Button
            onClick={() => void handlePay()}
            disabled={busy}
            size="lg"
            className="w-full bg-primary hover:bg-primary-dark"
          >
            {busy ? 'Opening payment...' : bookingCharge > 0 ? `Pay ₹${bookingCharge} Now →` : 'Confirm Booking →'}
          </Button>
        </CardContent>
      </Card>

      {/* Pro Membership Promotion */}
      <Card className="shadow-card border-2 border-accent bg-linear-to-br from-accent-light to-primary-light">
        <CardContent className="pt-6 pb-6">
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 bg-accent-gradient rounded-full flex items-center justify-center shrink-0">
              <Crown className="w-6 h-6 text-accent-foreground" />
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="font-heading font-bold text-foreground">Skip Booking Charges Forever!</h3>
                <Sparkles className="w-4 h-4 text-accent" />
              </div>
              <p className="text-sm font-body text-muted-foreground mb-4">
                Pro members don't pay booking charges on any service. Save ₹{bookingCharge} on this booking and on every future booking!
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link to="/membership">
                  <Button variant="outline" size="sm" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                    <Crown className="w-4 h-4 mr-2" />
                    Upgrade to Pro
                  </Button>
                </Link>
                <p className="text-xs font-body text-muted-foreground">
                  Starting at ₹299/month • Save on every booking
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
