import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  IndianRupee, 
  Calendar, 
  Clock,
  Users,
  Star,
  CreditCard,
  Banknote
} from "lucide-react";

interface EarningsData {
  todayEarnings: number;
  weeklyEarnings: number;
  monthlyEarnings: number;
  totalEarnings: number;
  completedJobs: number;
  averageJobValue: number;
  paymentMethods: {
    cash: number;
    online: number;
  };
  recentEarnings: Array<{
    date: string;
    amount: number;
    jobCount: number;
  }>;
}

interface ProviderEarningsDashboardProps {
  earnings: EarningsData;
  providerRating: number;
  totalReviews: number;
}

export function ProviderEarningsDashboard({ 
  earnings, 
  providerRating, 
  totalReviews 
}: ProviderEarningsDashboardProps) {
  
  const formatCurrency = (amount: number) => `₹${amount.toLocaleString()}`;
  
  const cashPercentage = earnings.paymentMethods.cash + earnings.paymentMethods.online > 0 
    ? (earnings.paymentMethods.cash / (earnings.paymentMethods.cash + earnings.paymentMethods.online)) * 100 
    : 0;

  return (
    <div className="space-y-6">
      {/* Main Earnings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-linear-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Earnings</CardTitle>
            <IndianRupee className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{formatCurrency(earnings.todayEarnings)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              From completed jobs today
            </p>
          </CardContent>
        </Card>

        <Card className="bg-linear-to-br from-accent/5 to-accent/10 border-accent/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <Calendar className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">{formatCurrency(earnings.weeklyEarnings)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Weekly performance
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(earnings.monthlyEarnings)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Monthly target progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(earnings.totalEarnings)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              From {earnings.completedJobs} completed jobs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Star className="w-5 h-5 text-yellow-500" />
              Performance Rating
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Average Rating</span>
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-yellow-500 text-yellow-500" />
                  <span className="font-bold">{providerRating.toFixed(1)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Reviews</span>
                <Badge variant="outline">{totalReviews}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Avg Job Value</span>
                <span className="font-bold">{formatCurrency(earnings.averageJobValue)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Payment Methods
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Banknote className="w-4 h-4 text-green-600" />
                  <span className="text-sm">Cash Payments</span>
                </div>
                <div className="text-right">
                  <div className="font-bold">{formatCurrency(earnings.paymentMethods.cash)}</div>
                  <div className="text-xs text-muted-foreground">{cashPercentage.toFixed(0)}%</div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span className="text-sm">Online Payments</span>
                </div>
                <div className="text-right">
                  <div className="font-bold">{formatCurrency(earnings.paymentMethods.online)}</div>
                  <div className="text-xs text-muted-foreground">{(100 - cashPercentage).toFixed(0)}%</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-accent" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {earnings.recentEarnings.slice(0, 3).map((day, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{day.date}</span>
                  <div className="text-right">
                    <div className="font-medium">{formatCurrency(day.amount)}</div>
                    <div className="text-xs text-muted-foreground">{day.jobCount} jobs</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Earnings Breakdown</CardTitle>
          <CardDescription>
            Detailed view of your earnings and job completion stats
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold text-primary">{earnings.completedJobs}</div>
              <div className="text-sm text-muted-foreground">Jobs Completed</div>
            </div>
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold text-accent">{formatCurrency(earnings.averageJobValue)}</div>
              <div className="text-sm text-muted-foreground">Avg Job Value</div>
            </div>
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold text-status-completed">{providerRating.toFixed(1)}</div>
              <div className="text-sm text-muted-foreground">Rating</div>
            </div>
            <div className="text-center p-4 bg-muted/30 rounded-lg">
              <div className="text-2xl font-bold text-status-in-progress">{totalReviews}</div>
              <div className="text-sm text-muted-foreground">Reviews</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}