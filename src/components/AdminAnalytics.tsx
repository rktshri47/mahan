import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { 
  TrendingUp, 
  TrendingDown, 
  IndianRupee, 
  Users, 
  Calendar, 
  Star,
  Target,
  Clock,
  CheckCircle,
  Building2
} from 'lucide-react';

interface AnalyticsData {
  bookingTrends: Array<{ month: string; bookings: number; revenue: number }>;
  servicePopularity: Array<{ service: string; count: number; percentage: number }>;
  providerPerformance: Array<{ name: string; rating: number; jobs: number; earnings: number }>;
  customerSatisfaction: Array<{ month: string; rating: number; reviews: number }>;
  revenueBreakdown: Array<{ category: string; amount: number; color: string }>;
}

interface AdminAnalyticsProps {
  data?: AnalyticsData;
}

const COLORS = ['var(--primary)', 'var(--accent)', 'var(--status-completed)', 'var(--status-in-progress)'] as const;

export const AdminAnalytics: React.FC<AdminAnalyticsProps> = ({ data }) => {
  const [activeTab, setActiveTab] = useState('overview');

  // Mock data for demonstration
  const mockData: AnalyticsData = {
    bookingTrends: [
      { month: 'Jan', bookings: 45, revenue: 125000 },
      { month: 'Feb', bookings: 52, revenue: 148000 },
      { month: 'Mar', bookings: 68, revenue: 189000 },
      { month: 'Apr', bookings: 81, revenue: 225000 },
      { month: 'May', bookings: 95, revenue: 268000 },
      { month: 'Jun', bookings: 112, revenue: 315000 },
    ],
    servicePopularity: [
      { service: 'House Cleaning', count: 156, percentage: 35 },
      { service: 'Plumbing', count: 98, percentage: 22 },
      { service: 'Electrical', count: 87, percentage: 20 },
      { service: 'Pest Control', count: 54, percentage: 12 },
      { service: 'Others', count: 48, percentage: 11 },
    ],
    providerPerformance: [
      { name: 'CleanPro Services', rating: 4.9, jobs: 89, earnings: 234000 },
      { name: 'QuickFix Plumbers', rating: 4.8, jobs: 76, earnings: 198000 },
      { name: 'Elite Electricians', rating: 4.7, jobs: 65, earnings: 167000 },
      { name: 'Home Care Plus', rating: 4.6, jobs: 58, earnings: 145000 },
    ],
    customerSatisfaction: [
      { month: 'Jan', rating: 4.5, reviews: 123 },
      { month: 'Feb', rating: 4.6, reviews: 145 },
      { month: 'Mar', rating: 4.7, reviews: 189 },
      { month: 'Apr', rating: 4.8, reviews: 234 },
      { month: 'May', rating: 4.8, reviews: 267 },
      { month: 'Jun', rating: 4.9, reviews: 298 },
    ],
    revenueBreakdown: [
      { category: 'Platform Fees', amount: 89000, color: COLORS[0] },
      { category: 'Provider Commissions', amount: 156000, color: COLORS[1] },
      { category: 'Service Charges', amount: 45000, color: COLORS[2] },
      { category: 'Additional Services', amount: 23000, color: COLORS[3] },
    ]
  };

  const analyticsData = data || mockData;

  const chartConfig = {
    bookings: {
      label: "Bookings",
      color: "var(--primary)",
    },
    revenue: {
      label: "Revenue",
      color: "var(--accent)",
    },
    rating: {
      label: "Rating",
      color: "var(--status-completed)",
    }
  };

  return (
    <div className="space-y-6">
      {/* Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="providers">Providers</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Booking Trends */}
            <Card>
              <CardHeader>
                <CardTitle>Booking Trends</CardTitle>
                <CardDescription>Monthly bookings and revenue growth</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={analyticsData.bookingTrends}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis className="text-xs" />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="bookings" fill="var(--color-bookings)" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* Customer Satisfaction */}
            <Card>
              <CardHeader>
                <CardTitle>Customer Satisfaction</CardTitle>
                <CardDescription>Average ratings and review count</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig}>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={analyticsData.customerSatisfaction}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis domain={[4, 5]} className="text-xs" />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line 
                        type="monotone" 
                        dataKey="rating" 
                        stroke="var(--color-rating)" 
                        strokeWidth={3}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="services" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Service Popularity */}
            <Card>
              <CardHeader>
                <CardTitle>Service Popularity</CardTitle>
                <CardDescription>Most requested services</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analyticsData.servicePopularity.map((service, index) => (
                    <div key={service.service} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="font-medium">{service.service}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{service.count} jobs</Badge>
                        <span className="text-sm text-muted-foreground">{service.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Service Distribution Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Service Distribution</CardTitle>
                <CardDescription>Visual breakdown of service requests</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig}>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={analyticsData.servicePopularity}
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        dataKey="count"
                        label={({ service, percentage }) => `${service} (${percentage}%)`}
                      >
                        {analyticsData.servicePopularity.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="providers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Providers</CardTitle>
              <CardDescription>Providers ranked by performance metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.providerPerformance.map((provider, index) => (
                  <div key={provider.name} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-sm font-semibold text-primary">#{index + 1}</span>
                      </div>
                      <div>
                        <p className="font-medium">{provider.name}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3 fill-current text-yellow-500" />
                            {provider.rating}
                          </span>
                          <span>{provider.jobs} jobs</span>
                          <span>₹{provider.earnings.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-status-completed-bg text-status-completed">
                      Top Performer
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financial" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Revenue Breakdown</CardTitle>
                <CardDescription>Income sources and distribution</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analyticsData.revenueBreakdown.map((item, index) => (
                    <div key={item.category} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-medium">{item.category}</span>
                      </div>
                      <span className="text-sm font-semibold">₹{item.amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Revenue Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Monthly Revenue</CardTitle>
                <CardDescription>Revenue growth over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={analyticsData.bookingTrends}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis className="text-xs" />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};