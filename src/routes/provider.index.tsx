import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { sendBookingSms } from "@/lib/sms.functions";
import RoleBasedRoute from "@/components/RoleBasedRoute";
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from '@/contexts/AuthContext';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, Clock, MapPin, Star, TrendingUp, Users, IndianRupee, Settings } from 'lucide-react';
import { toast } from "sonner";
import Header from '@/components/Header';
import PaymentConfirmationModal from '@/components/PaymentConfirmationModal';
import { ProviderBookingCard } from '@/components/ProviderBookingCard';
import { ProviderEarningsDashboard } from '@/components/ProviderEarningsDashboard';
import { ProviderProfileManagement } from '@/components/ProviderProfileManagement';

interface Booking {
  id: string;
  booking_reference: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  service_type: string;
  address: string | null;
  booking_date: string;
  booking_time: string;
  status: string;
  special_requirements?: string | null;
  total_amount?: number | null;
  payment_method?: string | null;
  created_at: string;
  assigned_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  payment_status?: string | null;
  payment_confirmed_at?: string | null;
}

interface ProviderStats {
  totalBookings: number;
  completedBookings: number;
  averageRating: number;
  totalEarnings: number;
}

interface ProviderProfile {
  id: string;
  user_id: string;
  business_name: string;
  contact_email: string;
  contact_phone: string;
  description?: string | null;
  experience_years: number | null;
  average_rating: number | null;
  total_reviews: number | null;
  status: string;
  created_at: string;
  profile_photo_url?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  service_radius?: number | null;
}

const ProviderDashboard = () => {
  const sendSmsFn = useServerFn(sendBookingSms);
  const { user } = useAuth();
  const { role } = useUserRole();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<ProviderStats>({
    totalBookings: 0,
    completedBookings: 0,
    averageRating: 0,
    totalEarnings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [providerProfile, setProviderProfile] = useState<ProviderProfile | null>(null);
  const [earningsData, setEarningsData] = useState({
    todayEarnings: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0,
    totalEarnings: 0,
    completedJobs: 0,
    averageJobValue: 0,
    paymentMethods: { cash: 0, online: 0 },
    recentEarnings: [] as Array<{ date: string; amount: number; jobCount: number }>
  });

  useEffect(() => {
    fetchProviderData();

    // Set up real-time subscription for provider's bookings
    const channel = supabase
      .channel('provider-bookings')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings'
        },
        (payload) => {
          console.log('Provider booking updated:', payload);
          fetchProviderData(); // Refresh data when bookings change
          
          // Show toast notification for new assignments
          if (payload.eventType === 'UPDATE' && (payload.new as { provider_id?: string | null } | undefined)?.provider_id && !(payload.old as { provider_id?: string | null } | undefined)?.provider_id) {
            // Check if this assignment is for this provider
            supabase
              .from('service_providers')
              .select('id')
              .eq('user_id', user?.id ?? '')
              .maybeSingle()
              .then(({ data: providerData }) => {
                if (providerData && (payload.new as { provider_id?: string | null } | undefined)?.provider_id === providerData.id) {
                  toast.success('New booking assigned to you!');
                }
              });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchProviderData = async () => {
    if (!user) return;

    try {
      // Get provider profile
      const { data: providerData } = await supabase
        .from('service_providers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!providerData) {
        setLoading(false);
        return;
      }

      // Transform the data to match our interface
      const transformedProfile: ProviderProfile = {
        ...providerData,
        coordinates: providerData.coordinates as { lat: number; lng: number; } | null,
      };

      setProviderProfile(transformedProfile);

      // Get assigned bookings with payment and amount info
      const { data: bookingsData } = await supabase
        .from('bookings')
        .select('*')
        .eq('provider_id', providerData.id)
        .order('created_at', { ascending: false });

      setBookings(bookingsData || []);

      // Calculate stats
      const totalBookings = bookingsData?.length || 0;
      const completedBookings = bookingsData?.filter(b => b.status === 'completed').length || 0;
      const totalEarnings = bookingsData?.filter(b => b.status === 'completed')
        .reduce((sum, booking) => sum + (booking.total_amount ?? 0), 0) || 0;
      
      setStats({
        totalBookings,
        completedBookings,
        averageRating: providerData.average_rating || 0,
        totalEarnings,
      });

      // Calculate earnings data
      const today = new Date();
      const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

      const completedBookingsData = bookingsData?.filter(b => b.status === 'completed') || [];
      
      const todayEarnings = completedBookingsData
        .filter(b => new Date(b.completed_at || b.created_at).toDateString() === today.toDateString())
        .reduce((sum, booking) => sum + (booking.total_amount ?? 0), 0);

      const weeklyEarnings = completedBookingsData
        .filter(b => new Date(b.completed_at || b.created_at) >= thisWeek)
        .reduce((sum, booking) => sum + (booking.total_amount ?? 0), 0);

      const monthlyEarnings = completedBookingsData
        .filter(b => new Date(b.completed_at || b.created_at) >= thisMonth)
        .reduce((sum, booking) => sum + (booking.total_amount ?? 0), 0);

      const cashPayments = completedBookingsData
        .filter(b => b.payment_method === 'cash_on_delivery')
        .reduce((sum, booking) => sum + (booking.total_amount ?? 0), 0);

      const onlinePayments = totalEarnings - cashPayments;

      setEarningsData({
        todayEarnings,
        weeklyEarnings,
        monthlyEarnings,
        totalEarnings,
        completedJobs: completedBookings,
        averageJobValue: completedBookings > 0 ? totalEarnings / completedBookings : 0,
        paymentMethods: { cash: cashPayments, online: onlinePayments },
        recentEarnings: [
          { date: 'Today', amount: todayEarnings, jobCount: completedBookingsData.filter(b => new Date(b.completed_at || b.created_at).toDateString() === today.toDateString()).length },
          { date: 'Yesterday', amount: 0, jobCount: 0 }, // Placeholder
          { date: 'This Week', amount: weeklyEarnings, jobCount: completedBookingsData.filter(b => new Date(b.completed_at || b.created_at) >= thisWeek).length }
        ]
      });

    } catch (error) {
      console.error('Error fetching provider data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId: string, newStatus: string) => {
    try {
      const updates: any = { status: newStatus };
      
      if (newStatus === 'accepted') {
        updates.started_at = new Date().toISOString();
      } else if (newStatus === 'completed') {
        updates.completed_at = new Date().toISOString();
      }

      const { error, data } = await supabase
        .from('bookings')
        .update(updates)
        .eq('id', bookingId)
        .select('*')
        .single();

      if (error) throw error;

      // Get user profile for SMS
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, phone')
        .eq('user_id', data.user_id)
        .single();

      // Send SMS notification for status updates
      if (profile?.phone) {
        try {
          await sendSmsFn({ data: {
              phone: profile.phone,
              customerName: profile.full_name || 'Customer',
              bookingReference: data.booking_reference,
              serviceType: data.service_type,
              bookingDate: new Date(data.booking_date).toLocaleDateString(),
              bookingTime: data.booking_time,
              address: data.address,
              type: 'status_update',
              status: newStatus === 'accepted' ? 'Accepted by Provider' : 
                     newStatus === 'in_progress' ? 'Work Started' :
                     newStatus === 'completed' ? 'Completed' : newStatus
            } });
          console.log('Status update SMS sent successfully');
        } catch (smsError) {
          console.error('SMS sending failed:', smsError);
          // Don't block the status update if SMS fails
        }
      }

      // Refresh data
      fetchProviderData();
    } catch (error) {
      console.error('Error updating booking status:', error);
    }
  };

  const handleCompleteBooking = (booking: Booking) => {
    // Set default values for payment if not present
    const bookingWithDefaults = {
      ...booking,
      total_amount: booking.total_amount || 50, // Default amount
      payment_method: booking.payment_method || 'cash_on_delivery' // Default payment method
    };
    setSelectedBooking(bookingWithDefaults);
    setPaymentModalOpen(true);
  };

  const confirmPaymentAndComplete = async (bookingId: string) => {
    if (!user) return;

    try {
      const { data, error } = await supabase.rpc('confirm_payment_and_complete_booking', {
        booking_id: bookingId,
        provider_user_id: user.id
      });

      if (error) throw error;

      // Refresh data
      fetchProviderData();
      
      toast.success('Job completed and payment confirmed successfully!');
    } catch (error) {
      console.error('Error completing booking:', error);
      toast.error('Failed to complete booking. Please try again.');
      throw error;
    }
  };

  const updateProviderProfile = async (updates: Partial<ProviderProfile>) => {
    if (!providerProfile) return;

    try {
      const { error } = await supabase
        .from('service_providers')
        .update(updates)
        .eq('id', providerProfile.id);

      if (error) throw error;

      setProviderProfile({ ...providerProfile, ...updates });
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile. Please try again.');
      throw error;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'accepted': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="animate-pulse">Loading provider dashboard...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">
            Provider Dashboard
          </h1>
          <p className="font-body text-muted-foreground">
            Manage your bookings and track your performance
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalBookings}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completedBookings}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
              <Star className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.averageRating.toFixed(1)}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Earnings</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{stats.totalEarnings.toLocaleString('en-IN')}</div>
            </CardContent>
          </Card>
        </div>

        {/* Bookings Management */}
        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="active">Active Jobs</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="earnings">Earnings</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {bookings.filter(b => ['assigned', 'accepted', 'in_progress'].includes(b.status)).length === 0 ? (
              <Card className="bg-linear-to-br from-muted/30 to-muted/10">
                <CardContent className="text-center py-12">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-heading font-medium text-lg mb-2">No Active Jobs</h3>
                  <p className="text-muted-foreground">
                    You don't have any active bookings at the moment. New jobs will appear here when assigned.
                  </p>
                </CardContent>
              </Card>
            ) : (
              bookings
                .filter(b => ['assigned', 'accepted', 'in_progress'].includes(b.status))
                .map((booking) => (
                  <ProviderBookingCard
                    key={booking.id}
                    booking={booking}
                    onUpdateStatus={updateBookingStatus}
                    onCompleteWithPayment={handleCompleteBooking}
                  />
                ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {bookings.filter(b => b.status === 'completed').length === 0 ? (
              <Card className="bg-linear-to-br from-status-completed-bg/30 to-status-completed-bg/10">
                <CardContent className="text-center py-12">
                  <TrendingUp className="w-12 h-12 text-status-completed mx-auto mb-4" />
                  <h3 className="font-heading font-medium text-lg mb-2">No Completed Jobs Yet</h3>
                  <p className="text-muted-foreground">
                    Completed jobs will be listed here. Start by accepting and completing your first job!
                  </p>
                </CardContent>
              </Card>
            ) : (
              bookings
                .filter(b => b.status === 'completed')
                .map((booking) => (
                  <ProviderBookingCard
                    key={booking.id}
                    booking={booking}
                  />
                ))
            )}
          </TabsContent>

          <TabsContent value="earnings" className="space-y-4">
            <ProviderEarningsDashboard
              earnings={earningsData}
              providerRating={stats.averageRating}
              totalReviews={providerProfile?.total_reviews || 0}
            />
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            {providerProfile ? (
              <ProviderProfileManagement
                profile={providerProfile}
                onUpdateProfile={updateProviderProfile}
              />
            ) : (
              <Card>
                <CardContent className="text-center py-8">
                  <p className="text-muted-foreground">Loading profile information...</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="availability">
            <Card>
              <CardHeader>
                <CardTitle>Manage Availability</CardTitle>
                <CardDescription>
                  Set your working hours and availability schedule
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Availability management coming soon...</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <PaymentConfirmationModal
          open={paymentModalOpen}
          onOpenChange={setPaymentModalOpen}
          booking={selectedBooking}
          onConfirmPayment={confirmPaymentAndComplete}
        />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/provider/")({
  head: () => ({
    meta: [
      { title: "Provider dashboard | Mangal Hands" },
      { name: "description", content: "Manage assigned jobs, earnings and your provider profile." },
      { property: "og:title", content: "Provider dashboard | Mangal Hands" },
      { property: "og:description", content: "Manage assigned jobs, earnings and your provider profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RoleBasedRoute requiredRole="provider">
      <ProviderDashboard />
    </RoleBasedRoute>
  ),
});
