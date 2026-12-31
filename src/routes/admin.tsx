import { createFileRoute } from "@tanstack/react-router";
import StaffRoute from "@/components/StaffRoute";
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/AdminSidebar";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  Users, 
  Calendar, 
  TrendingUp, 
  IndianRupee, 
  Clock, 
  CheckCircle, 
  XCircle,
  UserCheck,
  Building2,
  Shield,
  Crown,
  UserPlus,
  Bell,
  Settings,
  BarChart3,
  Search,
  Filter,
  FileText,
  LogOut,
  Home
} from 'lucide-react';
import { Link } from '@/lib/router-compat';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { AdminStatsCards } from '@/components/AdminStatsCards';
import { AdminBookingCard } from '@/components/AdminBookingCard';
import { AdminProviderCard } from '@/components/AdminProviderCard';
import { computeProviderStats } from '@/lib/provider-stats';
import { AdminAnalytics } from '@/components/AdminAnalytics';
import { AdminNotifications } from '@/components/AdminNotifications';
import { JobDetailModal } from '@/components/JobDetailModal';
import BlogManagement from '@/components/BlogManagement';
import ServicesManagement from '@/components/ServicesManagement';
import { ServiceChargesManagement } from '@/components/ServiceChargesManagement';
import { AdminWallets } from '@/components/AdminWallets';
import { AdminSettings } from '@/components/AdminSettings';
import { BookingCommissionControl } from '@/components/BookingCommissionControl';
import { AdminCancelBooking } from '@/components/AdminCancelBooking';
import { isPaidOnline } from '@/lib/wallet';
import { acceptBlockReason } from '@/lib/wallet';
import { AdminProviderReview } from '@/components/AdminProviderReview';
import { ProviderAssignmentControl } from '@/components/ProviderAssignmentControl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useUserRole } from '@/hooks/useUserRole';
import { AdminRefunds } from '@/components/AdminRefunds';
import { StaffOverview } from '@/components/StaffOverview';
import { formatRupees } from '@/lib/wallet';
import { areaLabel, dashboardSections, openRecommendationsQuery, hasFullDashboard, myAreasQuery, needsArea, providerAccess, staffCan, staffRoleLabel, staffRoleQuery } from '@/lib/staff';

interface AdminStats {
  totalBookings: number;
  totalProviders: number;
  totalCustomers: number;
  pendingProviders: number;
  activeBookings: number;
  completedBookings: number;
}

interface Provider {
  id: string;
  user_id: string;
  business_name: string;
  contact_email: string;
  contact_phone: string;
  status: string;
  application_date: string;
  average_rating: number | null;
  total_reviews: number | null;
  experience_years?: number | null;
  description?: string | null;
  approved_date?: string | null;
  approved_by?: string | null;
}

interface Booking {
  id: string;
  booking_reference: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  service_type: string;
  booking_date: string;
  booking_time: string;
  address: string;
  city?: string | null;
  postal_code?: string | null;
  city_id?: string | null;
  status: string;
  advance_amount?: number | null;
  advance_paid_at?: string | null;
  total_amount?: number | null;
  payment_method?: string | null;
  payment_status?: string | null;
  special_requirements?: string | null;
  provider_id?: string | null;
  assigned_at?: string | null;
  assigned_by?: string | null;
  customer_rating?: number | null;
  customer_review?: string | null;
  commission_amount?: number | null;
  commission_status?: string | null;
}

interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  roles: Array<{
    role: 'customer' | 'provider' | 'admin';
    created_at: string;
  }>;
}

const AdminDashboard = () => {
  const { user, signOut } = useAuth();
  const { isAdmin } = useUserRole();
  const { data: staffRole } = useQuery(staffRoleQuery(user?.id));
  // The database enforces every limit below; this only decides what the screen offers.
  const dashRole = staffRole ?? (isAdmin ? 'admin' : null);
  const fullDashboard = hasFullDashboard(dashRole);
  const sections = dashboardSections(dashRole);
  const panelLabel = fullDashboard ? 'Admin Panel' : staffRoleLabel(dashRole);
  const access = providerAccess(dashRole);
  const { data: openRecommendations = [] } = useQuery(openRecommendationsQuery(access !== 'view'));
  const recommendationByProvider = new Map(openRecommendations.map(item => [item.provider_id, item]));
  const canAssign = staffCan(dashRole, 'bookings_assign');
  const canPrice = staffCan(dashRole, 'bookings_pricing');
  const canChange = staffCan(dashRole, 'bookings_change');
  const { data: myAreas = [] } = useQuery(myAreasQuery(user?.id, needsArea(dashRole)));
  const scopeLine = needsArea(dashRole)
    ? (myAreas.length > 0 ? myAreas.map(areaLabel).join(', ') : 'No city assigned yet')
    : 'All cities';
  const [stats, setStats] = useState<AdminStats>({
    totalBookings: 0,
    totalProviders: 0,
    totalCustomers: 0,
    pendingProviders: 0,
    activeBookings: 0,
    completedBookings: 0,
  });
  const queryClient = useQueryClient();
  const [providerReview, setProviderReview] = useState<{ providerId: string; status: string } | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvedProviders, setApprovedProviders] = useState<Provider[]>([]);
  const [blockedProviderIds, setBlockedProviderIds] = useState<Set<string>>(new Set());
  const [defaultCommission, setDefaultCommission] = useState(0);
  // Separate filter states for each tab
  const [providersSearchTerm, setProvidersSearchTerm] = useState('');
  const [providersStatusFilter, setProvidersStatusFilter] = useState<string>('all');
  const [bookingsSearchTerm, setBookingsSearchTerm] = useState('');
  const [bookingsStatusFilter, setBookingsStatusFilter] = useState<string>('all');
  const [usersSearchTerm, setUsersSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [showJobDetail, setShowJobDetail] = useState(false);

  useEffect(() => {
    fetchAdminData();
    
    // Set up real-time subscription for bookings
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings'
        },
        (payload) => {
          console.log('Booking updated:', payload);
          fetchAdminData(); // Refresh data when bookings change
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchAdminData = async () => {
    queryClient.invalidateQueries({ queryKey: ['admin-assignment-options'] });
    try {
      // Fetch bookings
      const { data: bookingsData } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });

      // Fetch providers
      const { data: providersData } = await supabase
        .from('service_providers')
        .select('*')
        .order('application_date', { ascending: false });

      // Fetch user roles for customer count
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('role', 'customer');

      // Fetch all users from profiles
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      // Fetch all user roles
      const { data: allRolesData } = await supabase
        .from('user_roles')
        .select('user_id, role, created_at');

      // Wallets: which providers cannot accept new jobs right now
      const [{ data: walletRows }, { data: walletSettings }] = await Promise.all([
        supabase.from('provider_wallets').select('provider_id, balance, min_balance_override, status'),
        supabase.from('wallet_settings').select('min_balance, default_commission').maybeSingle(),
      ]);
      const walletByProvider = new Map((walletRows || []).map(w => [w.provider_id, w]));
      setBlockedProviderIds(new Set(
        (providersData || [])
          .filter(p => acceptBlockReason(walletByProvider.get(p.id) ?? null, walletSettings) !== null)
          .map(p => p.id)
      ));
      setDefaultCommission(walletSettings?.default_commission ?? 0);

      setBookings(bookingsData || []);
      setProviders(providersData || []);
      setApprovedProviders((providersData || []).filter(p => p.status === 'approved'));
      
      // Debug logging
      console.log('Fetched providers:', providersData?.length || 0);
      console.log('Approved providers:', (providersData || []).filter(p => p.status === 'approved').length);
      console.log('Provider statuses:', (providersData || []).map(p => ({ name: p.business_name, status: p.status })));
      
      // Transform users data by combining profiles with their roles
      const transformedUsers: User[] = (profilesData || []).map(profile => {
        const userRoles = (allRolesData || [])
          .filter(role => role.user_id === profile.user_id)
          .map(role => ({
            role: role.role as 'customer' | 'provider' | 'admin',
            created_at: role.created_at
          }));
          
        return {
          id: profile.user_id,
          email: profile.email || '',
          full_name: profile.full_name || '',
          created_at: profile.created_at,
          roles: userRoles
        };
      });
      
      setUsers(transformedUsers);

      // Calculate stats
      const totalBookings = bookingsData?.length || 0;
      const totalProviders = providersData?.length || 0;
      const totalCustomers = rolesData?.length || 0;
      const pendingProviders = providersData?.filter(p => p.status === 'pending').length || 0;
      const activeBookings = bookingsData?.filter(b => ['submitted', 'assigned', 'accepted', 'in_progress'].includes(b.status)).length || 0;
      const completedBookings = bookingsData?.filter(b => b.status === 'completed').length || 0;

      setStats({
        totalBookings,
        totalProviders,
        totalCustomers,
        pendingProviders,
        activeBookings,
        completedBookings,
      });

    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateProviderStatus = async (providerId: string, newStatus: string) => {
    setProviderReview({ providerId, status: newStatus });
  };

  const assignProviderToBooking = async (bookingId: string, providerId: string) => {
    try {
      const { error } = await supabase.rpc('admin_assign_provider', { p_booking_id: bookingId, p_provider_id: providerId });
      if (error) throw error;
      toast.success('Provider assigned successfully');
      fetchAdminData();
    } catch (error) {
      toast.error(error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' ? error.message : 'Failed to assign provider');
      throw error;
    }
  };

  const updateUserRole = async (userId: string, newRole: 'customer' | 'provider') => {
    try {
      // First, remove existing roles for this user
      const { error: removeError } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);
      // Admin access is changed only from Settings > Staff; the database refuses it here.
      if (removeError) throw removeError;

      // Then add the new role
      const { error } = await supabase
        .from('user_roles')
        .insert({
          user_id: userId,
          role: newRole
        });

      if (error) throw error;

      toast.success('User role updated successfully');
      fetchAdminData();
    } catch (error) {
      console.error('Error updating user role:', error);
      toast.error(error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' ? error.message : 'Failed to update user role');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
  };

  const handleNotificationMarkAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === notificationId 
          ? { ...notification, read: true }
          : notification
      )
    );
  };

  const handleNotificationDismiss = (notificationId: string) => {
    setNotifications(prev => 
      prev.filter(notification => notification.id !== notificationId)
    );
  };

  const handleJobView = (job: any) => {
    setSelectedJob(job);
    setShowJobDetail(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'approved': return 'bg-green-100 text-green-800';
      case 'suspended': return 'bg-red-100 text-red-800';
      case 'rejected': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-background">
          <AdminSidebar 
            activeSection={activeTab} 
            onSectionChange={setActiveTab}
            notificationCount={3}
            sections={sections}
            panelLabel={panelLabel}
          />
          <SidebarInset className="flex-1">
            <div className="container mx-auto px-4 py-8">
              <div className="text-center">
                <div className="animate-pulse">Loading admin dashboard...</div>
              </div>
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    );
  }

  const filteredProviders = providers.filter(provider => {
    // Add null checks to prevent filtering errors
    const businessName = provider.business_name || '';
    const contactEmail = provider.contact_email || '';
    const matchesSearch = businessName.toLowerCase().includes(providersSearchTerm.toLowerCase()) ||
                         contactEmail.toLowerCase().includes(providersSearchTerm.toLowerCase());
    const matchesStatus = providersStatusFilter === 'all'
      || (providersStatusFilter === 'recommended'
        ? provider.status === 'pending' && recommendationByProvider.has(provider.id)
        : provider.status === providersStatusFilter);
    return matchesSearch && matchesStatus;
  });

  const filteredBookings = bookings.filter(booking => {
    const bookingRef = booking.booking_reference || '';
    const customerName = booking.customer_name || '';
    const serviceType = booking.service_type || '';
    const matchesSearch = bookingRef.toLowerCase().includes(bookingsSearchTerm.toLowerCase()) ||
                         customerName.toLowerCase().includes(bookingsSearchTerm.toLowerCase()) ||
                         serviceType.toLowerCase().includes(bookingsSearchTerm.toLowerCase()) ||
                         (booking.city ?? '').toLowerCase().includes(bookingsSearchTerm.toLowerCase());
    const matchesStatus = bookingsStatusFilter === 'all' || booking.status === bookingsStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredUsers = users.filter(user => {
    const fullName = user.full_name || '';
    const email = user.email || '';
    const matchesSearch = fullName.toLowerCase().includes(usersSearchTerm.toLowerCase()) ||
                         email.toLowerCase().includes(usersSearchTerm.toLowerCase());
    return matchesSearch;
  });

  // Get current search and filter values based on active tab
  const getCurrentSearchTerm = () => {
    switch (activeTab) {
      case 'providers': return providersSearchTerm;
      case 'bookings': return bookingsSearchTerm;
      case 'users': return usersSearchTerm;
      default: return '';
    }
  };

  const getCurrentStatusFilter = () => {
    switch (activeTab) {
      case 'providers': return providersStatusFilter;
      case 'bookings': return bookingsStatusFilter;
      default: return 'all';
    }
  };

  const handleSearchChange = (value: string) => {
    switch (activeTab) {
      case 'providers': setProvidersSearchTerm(value); break;
      case 'bookings': setBookingsSearchTerm(value); break;
      case 'users': setUsersSearchTerm(value); break;
    }
  };

  const handleStatusFilterChange = (value: string) => {
    switch (activeTab) {
      case 'providers': setProvidersStatusFilter(value); break;
      case 'bookings': setBookingsStatusFilter(value); break;
    }
  };

  return (
    <SidebarProvider defaultOpen={false}>
      <div className="min-h-screen flex w-full bg-linear-to-br from-background via-background to-muted/20">
        <AdminSidebar 
          activeSection={activeTab} 
          onSectionChange={setActiveTab}
          notificationCount={3}
          sections={sections}
          panelLabel={panelLabel}
        />
        
        <SidebarInset className="flex-1 flex flex-col">
          <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
            <SidebarTrigger />
            <div className="flex-1 flex items-center justify-between">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold bg-hero-gradient bg-clip-text text-transparent truncate">
                  {fullDashboard ? 'Admin Dashboard' : `${staffRoleLabel(dashRole)} Dashboard`}
                </h1>
                {!fullDashboard && <p className="text-xs text-muted-foreground truncate">{scopeLine}</p>}
              </div>
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/">
                    <Home className="h-4 w-4" />
                    Back to Website
                  </Link>
                </Button>
                {fullDashboard && (
                  <>
                    <Button variant="outline" size="sm" onClick={() => setActiveTab('settings')}>
                      <Settings className="h-4 w-4 mr-2" />
                      Settings
                    </Button>
                    <Button size="sm">
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Export Report
                    </Button>
                  </>
                )}
                <Button variant="outline" size="sm" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-auto">
            <div className="container mx-auto px-4 py-8">
              {/* Search and Filter Bar */}
              {(activeTab === 'providers' || activeTab === 'bookings' || activeTab === 'users') && (
                <div className="flex items-center gap-4 bg-card p-4 rounded-lg border mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      placeholder={`Search ${activeTab}...`}
                      value={getCurrentSearchTerm()}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={getCurrentStatusFilter()} onValueChange={handleStatusFilterChange}>
                    <SelectTrigger className="w-48">
                      <Filter className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      {activeTab === 'providers' && (
                        <>
                          <SelectItem value="pending">Pending</SelectItem>
                          {access !== 'view' && <SelectItem value="recommended">City recommended</SelectItem>}
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                          <SelectItem value="suspended">Suspended</SelectItem>
                        </>
                      )}
                      {activeTab === 'bookings' && (
                        <>
                          <SelectItem value="submitted">Submitted</SelectItem>
                          <SelectItem value="assigned">Assigned</SelectItem>
                          <SelectItem value="accepted">Accepted</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Overview Section */}
              {activeTab === 'overview' && fullDashboard && (
                <div className="space-y-6">
                  {/* Stats Cards - Overview Only */}
                  <AdminStatsCards stats={stats} />
                  
                  {/* Analytics Charts */}
                  <AdminAnalytics />
                </div>
              )}

              {activeTab === 'overview' && !fullDashboard && (
                <StaffOverview
                  scope={`${staffRoleLabel(dashRole)} · ${scopeLine}`}
                  items={[
                    { label: 'Active bookings', value: stats.activeBookings },
                    { label: 'Completed jobs', value: stats.completedBookings },
                    { label: 'Providers', value: stats.totalProviders },
                    { label: 'Providers awaiting approval', value: stats.pendingProviders },
                  ]}
                />
              )}

              {activeTab === 'reschedules' && sections.includes('reschedules') && (
                <AdminRefunds only="reschedules" />
              )}

              {/* Providers Section */}
              {activeTab === 'providers' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-2xl font-semibold">Provider Management</h2>
                      <p className="text-muted-foreground">
                        Review applications and manage service providers
                      </p>
                    </div>
                    <Badge variant="outline" className="text-sm">
                      {filteredProviders.length} providers
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredProviders.map((provider) => (
                      <AdminProviderCard
                        key={provider.id}
                        provider={provider}
                        onUpdateStatus={updateProviderStatus}
                        stats={computeProviderStats(bookings, provider.id)}
                        access={access}
                        recommendation={recommendationByProvider.get(provider.id) ?? null}
                      />
                    ))}
                  </div>
                  
                  {filteredProviders.length === 0 && (
                    <Card>
                      <CardContent className="text-center py-12">
                        <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="font-semibold mb-2">No providers found</h3>
                        <p className="text-muted-foreground">
                          {providersSearchTerm || providersStatusFilter !== 'all' 
                            ? `Try adjusting your search or filter criteria. Found ${providers.length} total providers.`
                            : `No providers have registered yet. Database shows ${providers.length} providers.`
                          }
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Bookings Section */}
              {activeTab === 'bookings' && (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Booking Management</CardTitle>
                      <CardDescription>
                        Monitor and manage all platform bookings
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Reference</TableHead>
                              <TableHead>Customer</TableHead>
                              <TableHead>Service</TableHead>
                              <TableHead>Date</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Provider</TableHead>
                              <TableHead>Commission</TableHead>
                              <TableHead>Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredBookings.slice(0, 10).map((booking) => {
                              const assignedProvider = approvedProviders.find(p => p.id === booking.provider_id);
                              return (
                                <TableRow key={booking.id}>
                                  <TableCell className="font-medium">
                                    {booking.booking_reference}
                                  </TableCell>
                                  <TableCell>
                                    <div>{booking.customer_name}</div>
                                    {booking.city && (
                                      <div className="text-xs text-muted-foreground">
                                        {[booking.city, booking.postal_code].filter(Boolean).join(' • ')}
                                        {!booking.city_id && ' • outside your cities'}
                                      </div>
                                    )}
                                  </TableCell>
                                  <TableCell>{booking.service_type}</TableCell>
                                  <TableCell>{booking.booking_date}</TableCell>
                                  <TableCell>
                                    <Badge className={getStatusColor(booking.status)}>
                                      {booking.status}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    {assignedProvider ? (
                                      <div className="space-y-1">
                                        <div className="text-sm font-medium">{assignedProvider.business_name}</div>
                                        <div className="text-xs text-muted-foreground">
                                          Assigned {booking.assigned_at ? new Date(booking.assigned_at).toLocaleDateString() : ''}
                                        </div>
                                      </div>
                                    ) : (
                                      <Badge variant="outline">Unassigned</Badge>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {booking.status === 'cancelled' ? (
                                      <span className="text-sm text-muted-foreground">—</span>
                                    ) : !canPrice ? (
                                      <span className="text-sm text-muted-foreground">
                                        {booking.commission_amount != null ? formatRupees(booking.commission_amount) : 'Not set'}
                                      </span>
                                    ) : (
                                      <BookingCommissionControl
                                        bookingId={booking.id}
                                        bookingReference={booking.booking_reference}
                                        commissionAmount={booking.commission_amount ?? null}
                                        commissionStatus={booking.commission_status ?? 'pending'}
                                        jobAmount={booking.total_amount ?? null}
                                        advanceAmount={booking.advance_amount ?? null}
                                        amountEditable={booking.status !== 'completed' && !booking.advance_paid_at && !isPaidOnline(booking.payment_method, booking.payment_status)}
                                        defaultCommission={defaultCommission}
                                        onSaved={fetchAdminData}
                                      />
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {canAssign && ['submitted', 'assigned'].includes(booking.status) ? (
                                      <ProviderAssignmentControl bookingId={booking.id} reassignment={!!booking.provider_id} onAssign={async (id, providerId) => { try { await assignProviderToBooking(id, providerId); } catch { /* toast shown by assignment handler */ } }} />
                                    ) : (
                                      <span className="text-sm text-muted-foreground">
                                        {booking.status === 'completed' ? 'Completed' : 
                                         booking.status === 'in_progress' ? 'In Progress' :
                                         !canAssign ? 'View only' :
                                         approvedProviders.length === 0 ? 'No providers available' : 'N/A'}
                                      </span>
                                    )}
                                    {canChange && !['completed', 'cancelled'].includes(booking.status) && (
                                      <AdminCancelBooking bookingId={booking.id} bookingReference={booking.booking_reference} onCancelled={fetchAdminData} />
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                        {filteredBookings.length === 0 && (
                          <div className="text-center py-12">
                            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="font-semibold mb-2">No bookings found</h3>
                            <p className="text-muted-foreground">
                              {bookingsSearchTerm || bookingsStatusFilter !== 'all' 
                                ? `Try adjusting your search or filter criteria. Found ${bookings.length} total bookings.`
                                : `No bookings have been made yet. Database shows ${bookings.length} bookings.`
                              }
                            </p>
                          </div>
                        )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Users Section */}
              {activeTab === 'users' && (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>User Management</CardTitle>
                      <CardDescription>
                        Manage user roles and permissions
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Joined</TableHead>
                            <TableHead>Current Role</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredUsers.map((user) => (
                            <TableRow key={user.id}>
                              <TableCell className="font-medium">
                                {user.full_name || 'Unnamed User'}
                              </TableCell>
                              <TableCell>{user.email}</TableCell>
                              <TableCell>
                                {new Date(user.created_at).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {user.roles.map((roleObj, index) => (
                                    <Badge 
                                      key={index}
                                      className={
                                        roleObj.role === 'admin' 
                                          ? 'bg-red-100 text-red-800' 
                                          : roleObj.role === 'provider'
                                          ? 'bg-blue-100 text-blue-800'
                                          : 'bg-green-100 text-green-800'
                                      }
                                    >
                                      {roleObj.role === 'admin' && <Crown className="w-3 h-3 mr-1" />}
                                      {roleObj.role === 'provider' && <Building2 className="w-3 h-3 mr-1" />}
                                      {roleObj.role === 'customer' && <Users className="w-3 h-3 mr-1" />}
                                      {roleObj.role}
                                    </Badge>
                                  ))}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  {!user.roles.some(r => r.role === 'provider') && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateUserRole(user.id, 'provider')}
                                    >
                                      <Building2 className="w-4 h-4 mr-1" />
                                      Make Provider
                                    </Button>
                                  )}
                                  {!user.roles.some(r => r.role === 'customer') && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => updateUserRole(user.id, 'customer')}
                                    >
                                      <Users className="w-4 h-4 mr-1" />
                                      Make Customer
                                    </Button>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                        </Table>
                        {filteredUsers.length === 0 && (
                          <div className="text-center py-12">
                            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <h3 className="font-semibold mb-2">No users found</h3>
                            <p className="text-muted-foreground">
                              {usersSearchTerm 
                                ? `Try adjusting your search criteria. Found ${users.length} total users.`
                                : `No users have registered yet. Database shows ${users.length} users.`
                              }
                            </p>
                          </div>
                        )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Services Section */}
              {activeTab === 'services' && (
                <ServicesManagement />
              )}

              {/* Service Charges Section */}
              {activeTab === 'charges' && (
                <ServiceChargesManagement />
              )}

              {/* Wallets & Credits Section */}
              {activeTab === 'settings' && fullDashboard && (
                <AdminSettings />
              )}

              {activeTab === 'wallets' && sections.includes('wallets') && (
                <AdminWallets />
              )}

              {/* Analytics Section */}
              {activeTab === 'analytics' && (
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Platform Analytics</CardTitle>
                      <CardDescription>
                        View platform performance and insights
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">Analytics dashboard coming soon...</p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Blog Section */}
              {activeTab === 'blog' && (
                <div className="space-y-4">
                  <BlogManagement />
                </div>
              )}

              {/* Notifications Section */}
              {activeTab === 'notifications' && (
                <div className="space-y-4">
                  <AdminNotifications 
                    notifications={[]}
                    onMarkAsRead={(id) => console.log('Mark as read:', id)}
                    onDismiss={(id) => console.log('Dismiss:', id)}
                  />
                </div>
              )}
            </div>
          </main>
        </SidebarInset>
      </div>

      {providerReview && <AdminProviderReview key={`${providerReview.providerId}-${providerReview.status}`} providerId={providerReview.providerId} status={providerReview.status} onClose={() => setProviderReview(null)} onSaved={() => { fetchAdminData(); queryClient.invalidateQueries({ queryKey: ['staff', 'open-recommendations'] }); }} mode={access === 'review' ? 'decide' : access === 'recommend' ? 'recommend' : 'read'} />}

      {/* Job Detail Modal */}
      <JobDetailModal
        job={selectedJob}
        isOpen={showJobDetail}
        onClose={() => setShowJobDetail(false)}
        onUpdateStatus={async (jobId, status) => {
          console.log('Update job status:', jobId, status);
        }}
        onAssignProvider={assignProviderToBooking}
        availableProviders={approvedProviders}
      />
    </SidebarProvider>
  );
};

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin dashboard | Mangal Hands" },
      { name: "description", content: "Manage bookings, providers, services and blog content." },
      { property: "og:title", content: "Admin dashboard | Mangal Hands" },
      { property: "og:description", content: "Manage bookings, providers, services and blog content." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <StaffRoute>
      <AdminDashboard />
    </StaffRoute>
  ),
});
