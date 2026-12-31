import { createFileRoute } from "@tanstack/react-router";
import RoleBasedRoute from "@/components/RoleBasedRoute";
import React, { useEffect, useState, useMemo } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { ModernBookingCard } from "@/components/ModernBookingCard";
import { BookingFilters } from "@/components/BookingFilters";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import { RatingModal } from "@/components/RatingModal";
import { MembershipCard } from "@/components/MembershipCard";
import { useMembership } from "@/hooks/useMembership";
import { 
  Calendar, 
  Clock, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle, 
  Plus,
  Activity,
  Crown
} from "lucide-react";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { usePendingPaymentSync } from "@/hooks/useRazorpayCheckout";
import { Navigate } from "@/lib/router-compat";
import { isToday, isThisWeek, isThisMonth, isAfter, subMonths } from 'date-fns';
import { getServiceIcon } from "@/lib/service-icon";
import { CustomerCreditCard } from "@/components/CustomerCreditCard";
import type { PendingReschedule } from "@/components/BookingChangeActions";

interface Booking {
  id: string;
  booking_reference: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  service_type: string;
  booking_date: string;
  booking_time: string;
  address: string;
  status: string;
  special_requirements?: string | null;
  created_at: string;
  updated_at: string;
  assigned_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  customer_rating?: number | null;
  customer_review?: string | null;
  provider_id?: string | null;
  total_amount?: number | null;
  payment_status?: string | null;
  payment_method?: string | null;
  advance_amount?: number | null;
  advance_paid_at?: string | null;
  cancel_reason?: string | null;
  service_providers?: {
    id: string;
    business_name: string;
    contact_email: string;
    contact_phone: string;
    average_rating?: number | null;
    total_reviews?: number | null;
    description?: string | null;
    experience_years?: number | null;
  } | null;
  services?: {
    id: string;
    name: string;
    price_range: string;
  } | null;
  sub_services?: {
    id: string;
    name: string;
    price_range: string;
  } | null;
}

interface BookingFilter {
  search: string;
  status: string;
  dateRange: string;
}

function Dashboard() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BookingFilter>({
    search: '',
    status: 'all',
    dateRange: 'all'
  });
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [services, setServices] = useState<any[]>([]);
  const [showServices, setShowServices] = useState(false);
  const [creditBalance, setCreditBalance] = useState<number | null>(null);
  const [reschedules, setReschedules] = useState<Record<string, PendingReschedule>>({});
  const { toast } = useToast();
  const { user } = useAuth();
  const { role, loading: roleLoading } = useUserRole();
  const { membership, isPro } = useMembership();

  // Fetch available services
  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .order('is_popular', { ascending: false });

      if (error) throw error;
      if (data) setServices(data);
    } catch (error) {
      console.error('Error fetching services:', error);
    }
  };

  // Enhanced data fetching with joins
  const fetchBookings = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          service_providers (
            id,
            business_name,
            contact_email,
            contact_phone,
            average_rating,
            total_reviews,
            description,
            experience_years
          ),
          services (
            id,
            name,
            price_range
          ),
          sub_services (
            id,
            name,
            price_range
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching bookings:', error);
        toast({
          title: "Error",
          description: "Failed to load your bookings. Please try again.",
          variant: "destructive",
        });
        return;
      }

      if (data) {
        setBookings(data);
      }

      const [walletRes, rescheduleRes] = await Promise.all([
        supabase.from('customer_wallets').select('balance').eq('user_id', user.id).maybeSingle(),
        supabase
          .from('booking_reschedule_requests')
          .select('booking_id, new_date, new_time')
          .eq('user_id', user.id)
          .eq('status', 'pending'),
      ]);
      setCreditBalance(walletRes.data?.balance ?? null);
      setReschedules(
        Object.fromEntries(
          (rescheduleRes.data ?? []).map((row) => [row.booking_id, { new_date: row.new_date, new_time: row.new_time }]),
        ),
      );
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter bookings based on current filters
  const filteredBookings = useMemo(() => {
    let filtered = bookings;

    // Search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(booking => 
        booking.service_type.toLowerCase().includes(searchLower) ||
        booking.booking_reference.toLowerCase().includes(searchLower) ||
        booking.address.toLowerCase().includes(searchLower) ||
        booking.service_providers?.business_name?.toLowerCase().includes(searchLower)
      );
    }

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(booking => booking.status === filters.status);
    }

    // Date range filter
    if (filters.dateRange !== 'all') {
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.booking_date);
        switch (filters.dateRange) {
          case 'today':
            return isToday(bookingDate);
          case 'week':
            return isThisWeek(bookingDate);
          case 'month':
            return isThisMonth(bookingDate);
          case 'quarter':
            return isAfter(bookingDate, subMonths(new Date(), 3));
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [bookings, filters]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = bookings.length;
    const completed = bookings.filter(b => b.status === 'completed').length;
    const active = bookings.filter(b => ['submitted', 'assigned', 'accepted', 'in_progress'].includes(b.status)).length;
    const cancelled = bookings.filter(b => b.status === 'cancelled').length;

    return { total, completed, active, cancelled };
  }, [bookings]);

  // Handle rating submission
  const handleRateService = (booking: Booking) => {
    setSelectedBooking(booking);
    setRatingModalOpen(true);
  };

  const handleRatingSubmitted = () => {
    // Refresh bookings to get updated data
    fetchBookings();
  };

  useEffect(() => {
    fetchBookings();
    fetchServices();
  }, [user]);

  // Payments finished outside the app (for example in a UPI app) show up on the next visit.
  usePendingPaymentSync(() => void fetchBookings());


  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-subtle">
        <Header />
        <main className="py-20">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="space-y-6">
              <Skeleton className="h-12 w-64 mx-auto" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-24" />
                ))}
              </div>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-64" />
                ))}
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />
      
      <main className="py-20">
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Header Section */}
          <div className="text-center mb-8 animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-heading font-bold bg-gradient-primary bg-clip-text text-transparent mb-4">
              My Dashboard
            </h1>
            <p className="text-xl font-body text-muted-foreground max-w-2xl mx-auto">
              Track your service requests, manage bookings, and stay connected with providers
            </p>
            <div className="mt-6 flex justify-center gap-4">
              <Link to="/book-service">
                <Button size="lg" className="bg-primary hover:bg-primary-dark shadow-soft hover:shadow-accent transition-all duration-300">
                  <Plus className="w-5 h-5 mr-2" />
                  New Booking
                </Button>
              </Link>
              <Link to="/membership">
                <Button size="lg" variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground shadow-soft transition-all duration-300">
                  <Crown className="w-5 h-5 mr-2" />
                  Membership
                </Button>
              </Link>
            </div>
          </div>

          {/* Membership Card - Show if user is Pro member */}
          {isPro && membership && (
            <div className="animate-fade-in mb-8">
              <MembershipCard membership={membership} />
            </div>
          )}

          {user && creditBalance !== null && (
            <div className="animate-fade-in">
              <CustomerCreditCard userId={user.id} balance={creditBalance} />
            </div>
          )}

          {/* Browse Services Section */}
          <Card className="shadow-card border-0 bg-card-gradient animate-fade-in mb-8">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-heading font-bold text-foreground">Browse Services</h2>
                <Button 
                  variant="ghost" 
                  onClick={() => setShowServices(!showServices)}
                  className="text-primary"
                >
                  {showServices ? 'Hide' : 'Show All'}
                </Button>
              </div>
              {showServices && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
                  {services.map((service) => {
                    const IconComponent = getServiceIcon(service.icon);
                    return (
                      <Link 
                        key={service.id} 
                        to={`/book-service?service=${service.id}`}
                        className="group"
                      >
                        <Card className="h-full shadow-soft hover:shadow-accent transition-all duration-300 border hover:border-primary cursor-pointer">
                          <CardContent className="pt-6 text-center">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary/20 transition-colors">
                              <IconComponent className="w-6 h-6 text-primary" />
                            </div>
                            <h3 className="font-heading font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
                              {service.title}
                            </h3>
                            <p className="text-xs font-body text-muted-foreground">{service.price_range}</p>
                          </CardContent>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 animate-fade-in">
            <Card className="shadow-card hover:shadow-card-hover transition-all duration-300 bg-card-gradient border-0">
              <CardContent className="pt-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Activity className="w-5 h-5 text-primary mr-2" />
                  <div className="text-2xl font-bold text-primary">{stats.total}</div>
                </div>
                <p className="text-sm font-body text-muted-foreground">Total Bookings</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-hover transition-all duration-300 bg-card-gradient border-0">
              <CardContent className="pt-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  <CheckCircle className="w-5 h-5 text-status-completed mr-2" />
                  <div className="text-2xl font-bold text-status-completed">{stats.completed}</div>
                </div>
                <p className="text-sm font-body text-muted-foreground">Completed</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-hover transition-all duration-300 bg-card-gradient border-0">
              <CardContent className="pt-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  <Clock className="w-5 h-5 text-status-in-progress mr-2" />
                  <div className="text-2xl font-bold text-status-in-progress">{stats.active}</div>
                </div>
                <p className="text-sm font-body text-muted-foreground">Active</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-hover transition-all duration-300 bg-card-gradient border-0">
              <CardContent className="pt-6 text-center">
                <div className="flex items-center justify-center mb-2">
                  <AlertCircle className="w-5 h-5 text-status-cancelled mr-2" />
                  <div className="text-2xl font-bold text-status-cancelled">{stats.cancelled}</div>
                </div>
                <p className="text-sm font-body text-muted-foreground">Cancelled</p>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          {bookings.length > 0 && (
            <div className="animate-fade-in">
              <BookingFilters 
                onFilterChange={setFilters}
                totalCount={bookings.length}
                filteredCount={filteredBookings.length}
              />
            </div>
          )}

          {/* Bookings List */}
          {filteredBookings.length === 0 ? (
            <Card className="shadow-card border-0 bg-card-gradient animate-fade-in">
              <CardContent className="pt-12 pb-12 text-center">
                <div className="max-w-md mx-auto">
                  {bookings.length === 0 ? (
                    <>
                      <Calendar className="w-16 h-16 mx-auto text-muted-foreground mb-6" />
                      <h3 className="text-xl font-heading font-bold text-foreground mb-4">
                        No bookings yet
                      </h3>
                      <p className="font-body text-muted-foreground mb-6">
                        Start your journey by booking your first service. We're here to help with all your needs.
                      </p>
                      <Link to="/book-service">
                        <Button size="lg" className="bg-primary hover:bg-primary-dark shadow-soft hover:shadow-accent transition-all duration-300">
                          <Plus className="w-5 h-5 mr-2" />
                          Book Your First Service
                        </Button>
                      </Link>
                    </>
                  ) : (
                    <>
                      <TrendingUp className="w-16 h-16 mx-auto text-muted-foreground mb-6" />
                      <h3 className="text-xl font-heading font-bold text-foreground mb-4">
                        No bookings match your filters
                      </h3>
                      <p className="font-body text-muted-foreground mb-6">
                        Try adjusting your search criteria or clear the filters to see all bookings.
                      </p>
                      <Button 
                        variant="outline" 
                        onClick={() => setFilters({ search: '', status: 'all', dateRange: 'all' })}
                        className="shadow-soft"
                      >
                        Clear Filters
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {filteredBookings.map((booking, index) => (
                <div 
                  key={booking.id} 
                  className="animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <ModernBookingCard 
                    booking={booking} 
                    onRateService={handleRateService}
                    onPaymentChanged={fetchBookings}
                    creditBalance={creditBalance ?? 0}
                    pendingReschedule={reschedules[booking.id] ?? null}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
      <FloatingActionButton />

      {/* Rating Modal */}
      {selectedBooking && (
        <RatingModal
          open={ratingModalOpen}
          onOpenChange={setRatingModalOpen}
          booking={{
            id: selectedBooking.id,
            booking_reference: selectedBooking.booking_reference,
            service_type: selectedBooking.service_type,
            provider_business_name: selectedBooking.service_providers?.business_name
          }}
          onRatingSubmitted={handleRatingSubmitted}
        />
      )}
    </div>
  );
};

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "My bookings | Mangal Hands" },
      { name: "description", content: "View and manage your Mangal Hands bookings, addresses and membership." },
      { property: "og:title", content: "My bookings | Mangal Hands" },
      { property: "og:description", content: "View and manage your Mangal Hands bookings, addresses and membership." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RoleBasedRoute requiredRole="customer" fallbackPath="/admin">
      <Dashboard />
    </RoleBasedRoute>
  ),
});
