import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { sendBookingSms } from "@/lib/sms.functions";
import ProtectedRoute from "@/components/ProtectedRoute";
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from '@/contexts/AuthContext';
import { useUserRole } from '@/hooks/useUserRole';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, Clock, MapPin, Star, TrendingUp, Users, IndianRupee, Settings, AlertTriangle } from 'lucide-react';
import { Link } from '@/lib/router-compat';
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import Header from '@/components/Header';
import PaymentConfirmationModal from '@/components/PaymentConfirmationModal';
import { ProviderBookingCard } from '@/components/ProviderBookingCard';
import { ProviderEarningsDashboard } from '@/components/ProviderEarningsDashboard';
import { ProviderProfileManagement } from '@/components/ProviderProfileManagement';
import { ProviderWallet } from '@/components/ProviderWallet';
import { acceptBlockReason } from '@/lib/wallet';
import { ProviderReadiness } from '@/components/ProviderReadiness';
import { ProviderServicesManagement } from '@/components/ProviderServicesManagement';
import { ProviderAvailability } from '@/components/ProviderAvailability';
import { ProviderKycDocuments } from '@/components/ProviderKycDocuments';
import { visibleEmail } from '@/lib/profile';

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
  commission_amount?: number | null;
  commission_status?: string | null;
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
  verification_notes?: string | null;
  created_at: string;
  profile_photo_url?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  service_radius?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  accepting_jobs?: boolean;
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
  const [loadError, setLoadError] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [providerProfile, setProviderProfile] = useState<ProviderProfile | null>(null);
  const [declineBooking, setDeclineBooking] = useState<Booking | null>(null);
  const [acceptBlocked, setAcceptBlocked] = useState<string | null>(null);
  const [walletRefreshKey, setWalletRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState('active');
  const [resubmitting, setResubmitting] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [declining, setDeclining] = useState(false);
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
    setLoadError(false);

    try {
      // Get provider profile
      const { data: providerData, error: providerError } = await supabase
        .from('service_providers')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (providerError) throw providerError;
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

      // Wallet: can this provider accept new jobs right now?
      const [{ data: walletRow }, { data: walletSettings }] = await Promise.all([
        supabase.from('provider_wallets').select('balance, min_balance_override, status').eq('provider_id', providerData.id).maybeSingle(),
        supabase.from('wallet_settings').select('min_balance').maybeSingle(),
      ]);
      setAcceptBlocked(providerData.accepting_jobs === false ? 'New jobs are paused. Enable availability to accept new jobs.' : !walletRow ? 'Your wallet will be activated after approval.' : acceptBlockReason(walletRow, walletSettings));
      setWalletRefreshKey((key) => key + 1);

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
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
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
          {
            date: 'Yesterday',
            amount: completedBookingsData
              .filter(b => new Date(b.completed_at || b.created_at).toDateString() === yesterday.toDateString())
              .reduce((sum, booking) => sum + (booking.total_amount ?? 0), 0),
            jobCount: completedBookingsData.filter(b => new Date(b.completed_at || b.created_at).toDateString() === yesterday.toDateString()).length
          },
          { date: 'This Week', amount: weeklyEarnings, jobCount: completedBookingsData.filter(b => new Date(b.completed_at || b.created_at) >= thisWeek).length }
        ]
      });

    } catch (error) {
      setLoadError(true);
      console.error('Error fetching provider data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId: string, newStatus: string) => {
    try {
      const updates: any = { status: newStatus };
      
      if (newStatus === 'in_progress') {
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
      toast.error(
        error instanceof Object && 'message' in error && typeof error.message === 'string'
          ? error.message
          : 'Could not update this job. Please try again.'
      );
    }
  };

  const confirmDecline = async () => {
    if (!declineBooking) return;
    if (declineReason.trim().length < 3) {
      toast.error('Please give a short reason for declining.');
      return;
    }
    setDeclining(true);
    try {
      const { error } = await supabase.rpc('provider_decline_booking', {
        p_booking_id: declineBooking.id,
        p_reason: declineReason.trim(),
      });
      if (error) throw error;
      toast.success('Job declined. It has been sent back to the admin for reassignment.');
      setDeclineBooking(null);
      setDeclineReason('');
      fetchProviderData();
    } catch (error) {
      console.error('Error declining booking:', error);
      toast.error('Could not decline this job. Please try again.');
    } finally {
      setDeclining(false);
    }
  };

  const handleCompleteBooking = (booking: Booking) => {
    const bookingWithDefaults = {
      ...booking,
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
      if (updates.contact_email !== undefined && !visibleEmail(updates.contact_email)) throw new Error('Add a real contact email.');
      const locationUpdates = updates.coordinates ? { latitude: updates.coordinates.lat, longitude: updates.coordinates.lng } : {};
      const { error } = await supabase
        .from('service_providers')
        .update({ ...updates, ...locationUpdates })
        .eq('id', providerProfile.id);

      if (error) throw error;

      setProviderProfile({ ...providerProfile, ...updates, ...locationUpdates });
      fetchProviderData();
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile. Please try again.');
      throw error;
    }
  };

  const resubmitApplication = async () => {
    if (!providerProfile) return;
    setResubmitting(true);
    try {
      const { error } = await supabase.rpc('resubmit_provider_application', { p_provider_id: providerProfile.id });
      if (error) throw error;
      toast.success('Application resubmitted for admin review.');
      await fetchProviderData();
    } catch (error) {
      toast.error(error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' ? error.message : 'Could not resubmit your application.');
    } finally { setResubmitting(false); }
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

  if (loadError) {
    return <div className="min-h-screen bg-background"><Header /><div className="container mx-auto px-4 py-8"><Card><CardHeader><CardTitle>Could not load your provider account</CardTitle><CardDescription>Please try again. Your application has not been changed.</CardDescription></CardHeader><CardContent><Button onClick={() => fetchProviderData()}>Retry</Button></CardContent></Card></div></div>;
  }

  if (!providerProfile) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle>No provider application found</CardTitle>
              <CardDescription>
                Submit your provider application to start receiving jobs.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link to="/provider/register">Apply as a provider</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (providerProfile.status !== 'approved') {
    const statusInfo =
      providerProfile.status === 'pending'
        ? {
            title: 'Your application is under review',
            text: 'Our team is checking your details. You can receive and accept jobs once your application is approved. Meanwhile, you can keep your profile up to date below.',
          }
        : providerProfile.status === 'rejected'
          ? {
              title: 'Your application was not approved',
              text: 'Review the note below, update your profile and services, then resubmit your application.',
            }
          : {
              title: 'Your provider account is suspended',
              text: 'You cannot receive or accept jobs right now. Please contact us for help.',
            };

    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8 space-y-6">
          <Card className="border-accent/30 bg-accent/5">
            <CardContent className="pt-6">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <AlertTriangle className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1">
                  <h1 className="font-heading font-semibold text-lg text-foreground">{statusInfo.title}</h1>
                  <p className="text-sm text-muted-foreground">{statusInfo.text}</p>
                  {providerProfile.verification_notes && (
                    <p className="text-sm text-foreground pt-2">
                      <span className="font-medium">Note from admin: </span>
                      {providerProfile.verification_notes}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <ProviderReadiness profile={providerProfile} walletBlocked={acceptBlocked} refreshKey={walletRefreshKey} />
          <ProviderProfileManagement
            profile={providerProfile}
            onUpdateProfile={updateProviderProfile}
          />
          <ProviderServicesManagement providerId={providerProfile.id} onSaved={fetchProviderData} />
          <ProviderAvailability providerId={providerProfile.id} acceptingJobs={providerProfile.accepting_jobs ?? true} onSaved={fetchProviderData} />
          <Card><CardContent className="pt-6"><ProviderKycDocuments userId={providerProfile.user_id} /></CardContent></Card>
          {providerProfile.status === 'rejected' && <Button disabled={resubmitting} onClick={resubmitApplication}>{resubmitting ? 'Resubmitting...' : 'Resubmit for review'}</Button>}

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

        <ProviderReadiness profile={providerProfile} walletBlocked={acceptBlocked} refreshKey={walletRefreshKey} />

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
        {acceptBlocked && (
          <Card className="mb-6 border-status-cancelled/30 bg-status-cancelled-bg">
            <CardContent className="py-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <p className="min-w-0 text-sm text-status-cancelled">{acceptBlocked}</p>
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => setActiveTab(providerProfile.accepting_jobs === false ? 'availability' : 'wallet')}>
                  {providerProfile.accepting_jobs === false ? 'Availability' : 'Open wallet'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid h-auto w-full grid-cols-3 sm:grid-cols-7">
            <TabsTrigger value="active">Active Jobs</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="wallet">Wallet</TabsTrigger>
            <TabsTrigger value="earnings">Earnings</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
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
                    onDecline={(b) => { setDeclineReason(''); setDeclineBooking(b); }}
                    acceptBlockedReason={acceptBlocked}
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

          <TabsContent value="wallet" className="space-y-4">
            <ProviderWallet
              providerId={providerProfile.id}
              refreshKey={walletRefreshKey}
            />
          </TabsContent>

          <TabsContent value="earnings" className="space-y-4">
            <ProviderEarningsDashboard
              earnings={earningsData}
              providerRating={stats.averageRating}
              totalReviews={providerProfile?.total_reviews || 0}
            />
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <Card><CardContent className="pt-6"><ProviderKycDocuments userId={providerProfile.user_id} /></CardContent></Card>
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

          <TabsContent value="services">
            <ProviderServicesManagement providerId={providerProfile.id} onSaved={fetchProviderData} />
          </TabsContent>
          <TabsContent value="availability">
            <ProviderAvailability providerId={providerProfile.id} acceptingJobs={providerProfile.accepting_jobs ?? true} onSaved={fetchProviderData} />
          </TabsContent>
        </Tabs>

        <Dialog
          open={declineBooking !== null}
          onOpenChange={(open) => { if (!open) setDeclineBooking(null); }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Decline this job?</DialogTitle>
              <DialogDescription>
                The booking will not be cancelled. It goes back to the admin, who will assign another provider.
              </DialogDescription>
            </DialogHeader>
            <Textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Reason for declining"
              aria-label="Reason for declining"
              rows={3}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeclineBooking(null)} disabled={declining}>
                Keep job
              </Button>
              <Button onClick={confirmDecline} disabled={declining}>
                {declining ? 'Declining...' : 'Decline job'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
    <ProtectedRoute>
      <ProviderDashboard />
    </ProtectedRoute>
  ),
});
