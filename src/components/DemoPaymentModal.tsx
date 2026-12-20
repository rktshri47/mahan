import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, CreditCard, Smartphone, Building2, CheckCircle2, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface DemoPaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  title: string;
  description: string;
  onSuccess: (transactionId: string) => void;
  onFailure?: () => void;
}

export function DemoPaymentModal({
  open,
  onOpenChange,
  amount,
  title,
  description,
  onSuccess,
  onFailure,
}: DemoPaymentModalProps) {
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'success' | 'failed'>('idle');
  const [selectedMethod, setSelectedMethod] = useState<'card' | 'upi' | 'netbanking'>('card');
  const { toast } = useToast();

  const simulatePayment = async (shouldSucceed: boolean) => {
    setLoading(true);
    setPaymentStatus('idle');
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    if (shouldSucceed) {
      const transactionId = `DEMO_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setPaymentStatus('success');
      setLoading(false);
      
      toast({
        title: 'Payment Successful',
        description: `Transaction ID: ${transactionId}`,
      });
      
      setTimeout(() => {
        onSuccess(transactionId);
        onOpenChange(false);
        setPaymentStatus('idle');
      }, 1500);
    } else {
      setPaymentStatus('failed');
      setLoading(false);
      
      toast({
        title: 'Payment Failed',
        description: 'Payment simulation failed. Please try again.',
        variant: 'destructive',
      });
      
      if (onFailure) {
        setTimeout(() => {
          onFailure();
          setPaymentStatus('idle');
        }, 2000);
      } else {
        setTimeout(() => {
          setPaymentStatus('idle');
        }, 2000);
      }
    }
  };

  const handleClose = () => {
    if (!loading) {
      onOpenChange(false);
      setPaymentStatus('idle');
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Amount Display */}
          <Card className="bg-primary-light border-primary">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm font-body text-muted-foreground">Amount to Pay</p>
                <p className="text-3xl font-heading font-bold text-primary">₹{amount}</p>
              </div>
            </CardContent>
          </Card>

          {/* Payment Method Selection */}
          {paymentStatus === 'idle' && !loading && (
            <div className="space-y-3">
              <p className="text-sm font-body font-semibold text-foreground">Select Payment Method</p>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant={selectedMethod === 'card' ? 'default' : 'outline'}
                  onClick={() => setSelectedMethod('card')}
                  className="flex-col h-auto py-3"
                >
                  <CreditCard className="w-5 h-5 mb-1" />
                  <span className="text-xs">Card</span>
                </Button>
                <Button
                  variant={selectedMethod === 'upi' ? 'default' : 'outline'}
                  onClick={() => setSelectedMethod('upi')}
                  className="flex-col h-auto py-3"
                >
                  <Smartphone className="w-5 h-5 mb-1" />
                  <span className="text-xs">UPI</span>
                </Button>
                <Button
                  variant={selectedMethod === 'netbanking' ? 'default' : 'outline'}
                  onClick={() => setSelectedMethod('netbanking')}
                  className="flex-col h-auto py-3"
                >
                  <Building2 className="w-5 h-5 mb-1" />
                  <span className="text-xs">Net Banking</span>
                </Button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="text-center py-8">
              <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary mb-4" />
              <p className="text-sm font-body text-muted-foreground">Processing payment...</p>
            </div>
          )}

          {/* Success State */}
          {paymentStatus === 'success' && (
            <div className="text-center py-8">
              <CheckCircle2 className="w-16 h-16 mx-auto text-status-completed mb-4" />
              <p className="text-lg font-heading font-bold text-status-completed">Payment Successful!</p>
            </div>
          )}

          {/* Failed State */}
          {paymentStatus === 'failed' && (
            <div className="text-center py-8">
              <XCircle className="w-16 h-16 mx-auto text-destructive mb-4" />
              <p className="text-lg font-heading font-bold text-destructive">Payment Failed</p>
              <p className="text-sm font-body text-muted-foreground mt-2">Please try again</p>
            </div>
          )}

          {/* Demo Buttons */}
          {paymentStatus === 'idle' && !loading && (
            <div className="space-y-2 pt-4 border-t">
              <p className="text-xs font-body text-muted-foreground text-center mb-3">
                🎭 Demo Mode: Choose outcome
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => simulatePayment(true)}
                  className="bg-status-completed hover:bg-status-completed/90"
                >
                  Simulate Success
                </Button>
                <Button
                  onClick={() => simulatePayment(false)}
                  variant="destructive"
                >
                  Simulate Failure
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
