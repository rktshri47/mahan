import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  IndianRupee,
  Clock, 
  CheckCircle,
  Building2,
  AlertTriangle,
  Star,
  Target
} from 'lucide-react';

interface AdminStats {
  totalBookings: number;
  totalProviders: number;
  totalCustomers: number;
  pendingProviders: number;
  activeBookings: number;
  completedBookings: number;
  totalRevenue?: number;
  avgRating?: number;
  conversionRate?: number;
}

interface AdminStatsCardsProps {
  stats: AdminStats;
}

export const AdminStatsCards: React.FC<AdminStatsCardsProps> = ({ stats }) => {
  const statsConfig = [
    {
      title: "Total Revenue",
      value: `₹${(stats.totalRevenue || 0).toLocaleString()}`,
      icon: IndianRupee,
      description: "Platform revenue",
      trend: "+12.5%",
      trendUp: true,
      gradient: "bg-hero-gradient"
    },
    {
      title: "Active Bookings",
      value: stats.activeBookings,
      icon: Calendar,
      description: "Currently active",
      trend: "+8.2%",
      trendUp: true,
      gradient: "bg-accent-gradient"
    },
    {
      title: "Total Providers",
      value: stats.totalProviders,
      icon: Building2,
      description: "Registered providers",
      trend: "+15.3%",
      trendUp: true,
      gradient: "bg-card-gradient"
    },
    {
      title: "Customers",
      value: stats.totalCustomers,
      icon: Users,
      description: "Total customers",
      trend: "+22.1%",
      trendUp: true,
      gradient: "bg-card-gradient"
    },
    {
      title: "Pending Reviews",
      value: stats.pendingProviders,
      icon: AlertTriangle,
      description: "Awaiting approval",
      trend: "-5.2%",
      trendUp: false,
      gradient: "bg-gradient-to-br from-status-submitted-bg to-status-submitted"
    },
    {
      title: "Platform Rating",
      value: `${stats.avgRating || 4.8}/5`,
      icon: Star,
      description: "Average rating",
      trend: "+0.3",
      trendUp: true,
      gradient: "bg-gradient-to-br from-status-completed-bg to-status-completed"
    },
    {
      title: "Conversion Rate",
      value: `${stats.conversionRate || 87}%`,
      icon: Target,
      description: "Booking success",
      trend: "+4.1%",
      trendUp: true,
      gradient: "bg-gradient-to-br from-status-accepted-bg to-status-accepted"
    },
    {
      title: "Completed Jobs",
      value: stats.completedBookings,
      icon: CheckCircle,
      description: "Successfully completed",
      trend: "+18.7%",
      trendUp: true,
      gradient: "bg-gradient-to-br from-status-completed-bg to-status-completed"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statsConfig.map((stat, index) => (
        <Card key={index} className="relative overflow-hidden group hover:shadow-card-hover transition-all duration-300">
          <div className={`absolute inset-0 opacity-5 ${stat.gradient}`} />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
            <div className={`p-2 rounded-lg ${stat.gradient} opacity-80`}>
              <stat.icon className="h-4 w-4 text-white" />
            </div>
          </CardHeader>
          <CardContent className="relative">
            <div className="text-2xl font-bold text-foreground mb-1">
              {stat.value}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
              <Badge 
                variant="outline" 
                className={`text-xs ${
                  stat.trendUp 
                    ? 'text-status-completed border-status-completed/30 bg-status-completed-bg' 
                    : 'text-status-cancelled border-status-cancelled/30 bg-status-cancelled-bg'
                }`}
              >
                <TrendingUp className={`h-3 w-3 mr-1 ${stat.trendUp ? '' : 'rotate-180'}`} />
                {stat.trend}
              </Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};