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
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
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

const analyticsSchema = z.object({
  bookingTrends: z.array(z.object({ month: z.string(), bookings: z.number(), revenue: z.number() })),
  servicePopularity: z.array(z.object({ service: z.string(), count: z.number(), percentage: z.number() })),
  providerPerformance: z.array(z.object({ name: z.string(), rating: z.number(), jobs: z.number(), earnings: z.number() })),
  customerSatisfaction: z.array(z.object({ month: z.string(), rating: z.number().nullable(), reviews: z.number() })),
  revenueBreakdown: z.array(z.object({ category: z.string(), amount: z.number() })),
});

type AnalyticsData = z.infer<typeof analyticsSchema>;

const EMPTY_ANALYTICS: AnalyticsData = {
  bookingTrends: [],
  servicePopularity: [],
  providerPerformance: [],
  customerSatisfaction: [],
  revenueBreakdown: [],
};

const COLORS = ['var(--primary)', 'var(--accent)', 'var(--status-completed)', 'var(--status-in-progress)'] as const;

const EmptyNote = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-muted-foreground py-6 text-center">{children}</p>
);

export const AdminAnalytics: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData>(EMPTY_ANALYTICS);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>('loading');

  // Real figures from bookings, providers and the wallet ledger
  useEffect(() => {
    let active = true;
    supabase.rpc('get_admin_analytics').then(({ data, error }) => {
      if (!active) return;
      const parsed = error ? null : analyticsSchema.safeParse(data);
      if (parsed?.success) {
        setAnalyticsData(parsed.data);
        setLoadState('ready');
      } else {
        console.error('Error loading analytics:', error ?? parsed?.error);
        setLoadState('failed');
      }
    });
    return () => {
      active = false;
    };
  }, []);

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

  if (loadState === 'loading') {
    return <EmptyNote>Loading analytics...</EmptyNote>;
  }

  if (loadState === 'failed') {
    return <EmptyNote>Analytics could not be loaded. Please refresh the page.</EmptyNote>;
  }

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
                      <YAxis domain={[0, 5]} className="text-xs" />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line 
                        type="monotone" 
                        dataKey="rating" 
                        stroke="var(--color-rating)" 
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        connectNulls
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
                  {analyticsData.servicePopularity.length === 0 && <EmptyNote>No bookings yet.</EmptyNote>}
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
                {analyticsData.providerPerformance.length === 0 && (
                  <EmptyNote>No completed jobs yet. Providers appear here after their first completed job.</EmptyNote>
                )}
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
                            {provider.rating > 0 ? provider.rating.toFixed(1) : '—'}
                          </span>
                          <span>{provider.jobs} jobs</span>
                          <span>₹{provider.earnings.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </div>
                    {index === 0 && (
                      <Badge variant="outline" className="bg-status-completed-bg text-status-completed">
                        Top Performer
                      </Badge>
                    )}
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
                <CardDescription>Job value, commission and wallet movements</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analyticsData.revenueBreakdown.map((item, index) => (
                    <div key={item.category} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="font-medium">{item.category}</span>
                      </div>
                      <span className="text-sm font-semibold">₹{item.amount.toLocaleString('en-IN')}</span>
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