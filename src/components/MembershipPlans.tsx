import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Crown, Zap } from 'lucide-react';
import { DemoPaymentModal } from './DemoPaymentModal';
import { useMembership } from '@/hooks/useMembership';
import { useToast } from '@/hooks/use-toast';

interface MembershipPlansProps {
  onPurchaseComplete?: () => void;
}

export function MembershipPlans({ onPurchaseComplete }: MembershipPlansProps) {
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<{ type: 'monthly' | 'annual'; amount: number } | null>(null);
  const { createMembership, isPro } = useMembership();
  const { toast } = useToast();

  const plans = [
    {
      type: 'monthly' as const,
      name: 'Monthly Pro',
      price: 299,
      period: 'per month',
      savings: null,
      features: [
        'No booking charges on all services',
        'Priority customer support',
        'Exclusive member-only offers',
        'Early access to new services',
        'Flexible monthly billing',
      ],
      popular: false,
    },
    {
      type: 'annual' as const,
      name: 'Annual Pro',
      price: 2999,
      period: 'per year',
      savings: 'Save ₹589 (16%)',
      features: [
        'Everything in Monthly Pro',
        'Maximum savings with annual billing',
        'Priority booking slots',
        'Dedicated account manager',
        'Special festival offers',
      ],
      popular: true,
    },
  ];

  const handleBuyNow = (plan: typeof plans[0]) => {
    setSelectedPlan({ type: plan.type, amount: plan.price });
    setPaymentModalOpen(true);
  };

  const handlePaymentSuccess = async (transactionId: string) => {
    if (!selectedPlan) return;

    const { error } = await createMembership(selectedPlan.type, selectedPlan.amount);

    if (error) {
      toast({
        title: 'Error',
        description: error,
        variant: 'destructive',
      });
      return;
    }

    toast({
      title: 'Welcome to Pro! 🎉',
      description: 'Your membership is now active. Enjoy all the benefits!',
    });

    if (onPurchaseComplete) {
      onPurchaseComplete();
    }
  };

  if (isPro) {
    return (
      <Card className="shadow-card border-2 border-primary bg-linear-to-br from-primary-light to-accent-light">
        <CardContent className="pt-12 pb-12 text-center">
          <div className="w-20 h-20 bg-hero-gradient rounded-full flex items-center justify-center mx-auto mb-6">
            <Crown className="w-10 h-10 text-primary-foreground" />
          </div>
          <h3 className="text-2xl font-heading font-bold text-foreground mb-4">
            You're Already a Pro Member! 👑
          </h3>
          <p className="font-body text-muted-foreground max-w-md mx-auto">
            Continue enjoying all the exclusive benefits of your Pro membership.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
        {plans.map((plan) => (
          <Card
            key={plan.type}
            className={`relative shadow-card hover:shadow-card-hover transition-all duration-300 ${
              plan.popular
                ? 'border-2 border-primary shadow-accent'
                : 'border'
            }`}
          >
            {plan.popular && (
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-linear-to-r from-primary to-accent text-primary-foreground px-4 py-1">
                  <Zap className="w-3 h-3 mr-1" />
                  Most Popular
                </Badge>
              </div>
            )}

            <CardHeader className="text-center pb-6 pt-8">
              <CardTitle className="text-2xl font-heading font-bold text-foreground mb-2">
                {plan.name}
              </CardTitle>
              <div className="mt-4">
                <span className="text-5xl font-heading font-bold text-primary">₹{plan.price}</span>
                <span className="text-sm font-body text-muted-foreground ml-2">{plan.period}</span>
              </div>
              {plan.savings && (
                <Badge variant="outline" className="mt-3 bg-status-completed-bg text-status-completed border-status-completed">
                  {plan.savings}
                </Badge>
              )}
            </CardHeader>

            <CardContent>
              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <Check className="w-5 h-5 text-status-completed mr-3 shrink-0 mt-0.5" />
                    <span className="text-sm font-body text-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => handleBuyNow(plan)}
                className={`w-full ${
                  plan.popular
                    ? 'bg-primary hover:bg-primary-dark'
                    : 'bg-accent hover:bg-accent-dark'
                }`}
                size="lg"
              >
                <Crown className="w-4 h-4 mr-2" />
                Buy {plan.name}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Demo Payment Modal */}
      {selectedPlan && (
        <DemoPaymentModal
          open={paymentModalOpen}
          onOpenChange={setPaymentModalOpen}
          amount={selectedPlan.amount}
          title="Complete Your Membership Purchase"
          description={`You're purchasing a ${selectedPlan.type} Pro membership`}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </>
  );
}
