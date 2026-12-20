import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Crown, Calendar, Check } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from '@/lib/router-compat';

interface MembershipCardProps {
  membership: {
    plan: 'monthly' | 'annual';
    status: string;
    expires_at: string;
    amount_paid: number;
  };
}

export function MembershipCard({ membership }: MembershipCardProps) {
  const benefits = [
    'No booking charges',
    'Priority support',
    'Exclusive offers',
    'Early access to new services'
  ];

  return (
    <Card className="shadow-card border-2 border-primary bg-linear-to-br from-primary-light to-accent-light animate-fade-in">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-2">
            <div className="w-12 h-12 bg-hero-gradient rounded-full flex items-center justify-center">
              <Crown className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-foreground text-lg flex items-center">
                Pro Member
                <Badge className="ml-2 bg-primary text-primary-foreground">
                  {membership.plan === 'monthly' ? 'Monthly' : 'Annual'}
                </Badge>
              </h3>
              <p className="text-sm font-body text-muted-foreground">Active Membership</p>
            </div>
          </div>
          <Badge variant="outline" className="bg-status-completed-bg text-status-completed border-status-completed">
            Active
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4 p-4 bg-background/50 rounded-lg">
          <div>
            <p className="text-xs font-body text-muted-foreground">Expires On</p>
            <div className="flex items-center space-x-1 mt-1">
              <Calendar className="w-4 h-4 text-primary" />
              <p className="text-sm font-body font-semibold text-foreground">
                {format(new Date(membership.expires_at), 'MMM dd, yyyy')}
              </p>
            </div>
          </div>
          <div>
            <p className="text-xs font-body text-muted-foreground">Amount Paid</p>
            <p className="text-sm font-body font-semibold text-foreground mt-1">
              ₹{membership.amount_paid}
            </p>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          <p className="text-sm font-body font-semibold text-foreground">Your Benefits:</p>
          <div className="grid grid-cols-2 gap-2">
            {benefits.map((benefit, index) => (
              <div key={index} className="flex items-center space-x-2">
                <Check className="w-4 h-4 text-status-completed shrink-0" />
                <span className="text-xs font-body text-muted-foreground">{benefit}</span>
              </div>
            ))}
          </div>
        </div>

        <Link to="/membership">
          <Button variant="outline" className="w-full">
            Manage Membership
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
