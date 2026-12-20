import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  Building2, 
  Mail, 
  Phone, 
  Calendar, 
  Star, 
  Users,
  IndianRupee,
  TrendingUp,
  Clock,
  Wrench,
  BarChart3,
  CheckCircle,
  XCircle,
  AlertTriangle
} from 'lucide-react';
import { ProviderServices } from './ProviderServices';
import { ProviderJobHistory } from './ProviderJobHistory';
import { JobDetailModal } from './JobDetailModal';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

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

interface Job {
  id: string;
  booking_reference: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  service_type: string;
  booking_date: string;
  booking_time: string;
  address: string;
  status: string;
  total_amount: number | null;
  customer_rating: number | null;
  customer_review: string | null;
  created_at: string;
  completed_at: string | null;
  payment_method: string | null;
  payment_status: string | null;
  special_requirements: string | null;
  completion_notes: string | null;
  completion_photos: any;
  provider_id: string | null;
  assigned_at: string | null;
  started_at: string | null;
  payment_confirmed_at: string | null;
}

interface ProviderAvailability {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

interface ProviderDeepDiveModalProps {
  provider: Provider | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (providerId: string, status: string) => void;
  totalBookings?: number;
  totalEarnings?: number;
}

export const ProviderDeepDiveModal: React.FC<ProviderDeepDiveModalProps> = ({
  provider,
  isOpen,
  onClose,
  onUpdateStatus,
  totalBookings = 0,
  totalEarnings = 0
}) => {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [availability, setAvailability] = useState<ProviderAvailability[]>([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [jobHistoryKey, setJobHistoryKey] = useState(0);

  useEffect(() => {
    if (provider?.id && isOpen) {
      fetchProviderAvailability();
    }
  }, [provider?.id, isOpen]);

  const fetchProviderAvailability = async () => {
    if (!provider?.id) return;
    
    setLoadingAvailability(true);
    try {
      const { data, error } = await supabase
        .from('provider_availability')
        .select('*')
        .eq('provider_id', provider.id)
        .order('day_of_week');

      if (error) throw error;
      setAvailability(data || []);
    } catch (error) {
      console.error('Error fetching provider availability:', error);
    } finally {
      setLoadingAvailability(false);
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'pending':
        return { 
          color: 'bg-status-submitted-bg text-status-submitted border-status-submitted/30',
          icon: Clock,
          label: 'Pending Review'
        };
      case 'approved':
        return { 
          color: 'bg-status-completed-bg text-status-completed border-status-completed/30',
          icon: CheckCircle,
          label: 'Approved'
        };
      case 'rejected':
        return { 
          color: 'bg-status-cancelled-bg text-status-cancelled border-status-cancelled/30',
          icon: XCircle,
          label: 'Rejected'
        };
      case 'suspended':
        return { 
          color: 'bg-status-cancelled-bg text-status-cancelled border-status-cancelled/30',
          icon: AlertTriangle,
          label: 'Suspended'
        };
      default:
        return { 
          color: 'bg-muted text-muted-foreground border-border',
          icon: Clock,
          label: status
        };
    }
  };

  const getDayName = (dayOfWeek: number) => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek] || 'Unknown';
  };

  const handleJobStatusUpdate = async (jobId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', jobId);

      if (error) throw error;
      
      toast.success(`Job status updated to ${status}`);
      setJobHistoryKey(prev => prev + 1); // Force refresh job history
      setSelectedJob(null); // Close the job detail modal
    } catch (error) {
      console.error('Error updating job status:', error);
      toast.error('Failed to update job status');
      throw error;
    }
  };

  const handleJobProviderAssignment = async (jobId: string, providerId: string) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ 
          provider_id: providerId, 
          status: 'assigned',
          assigned_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', jobId);

      if (error) throw error;
      
      toast.success('Provider assigned successfully');
      setJobHistoryKey(prev => prev + 1); // Force refresh job history
    } catch (error) {
      console.error('Error assigning provider:', error);
      toast.error('Failed to assign provider');
      throw error;
    }
  };

  if (!provider) return null;

  const statusConfig = getStatusConfig(provider.status);
  const StatusIcon = statusConfig.icon;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                {provider.business_name}
              </DialogTitle>
              <DialogDescription className="flex items-center gap-2 mt-1">
                <Calendar className="h-4 w-4" />
                Applied {new Date(provider.application_date).toLocaleDateString()}
              </DialogDescription>
            </div>
            <Badge variant="outline" className={statusConfig.color}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {statusConfig.label}
            </Badge>
          </div>
        </DialogHeader>

        <Tabs defaultValue="overview" className="mt-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="jobs">Job History</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* Contact Information */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Contact Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{provider.contact_email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{provider.contact_phone}</span>
                </div>
              </div>
            </div>

            <Separator />

            {/* Performance Metrics */}
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Performance Overview
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 rounded-lg bg-muted/30">
                  <div className="flex items-center justify-center gap-1 text-lg font-semibold">
                    <Star className="h-5 w-5 fill-current text-yellow-500" />
                    {(provider.average_rating ?? 0).toFixed(1)}
                  </div>
                  <p className="text-xs text-muted-foreground">{provider.total_reviews} reviews</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted/30">
                  <div className="flex items-center justify-center gap-1 text-lg font-semibold">
                    <Users className="h-5 w-5 text-muted-foreground" />
                    {totalBookings}
                  </div>
                  <p className="text-xs text-muted-foreground">Total jobs</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted/30">
                  <div className="flex items-center justify-center gap-1 text-lg font-semibold">
                    <IndianRupee className="h-5 w-5 text-muted-foreground" />
                    ₹{totalEarnings.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground">Total earnings</p>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted/30">
                  <div className="flex items-center justify-center gap-1 text-lg font-semibold">
                    <TrendingUp className="h-5 w-5 text-status-completed" />
                    {provider.experience_years || 0}+
                  </div>
                  <p className="text-xs text-muted-foreground">Years exp.</p>
                </div>
              </div>
            </div>

            {/* Description */}
            {provider.description && (
              <>
                <Separator />
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                    Description
                  </h4>
                  <p className="text-sm leading-relaxed">{provider.description}</p>
                </div>
              </>
            )}

            {/* Action Buttons */}
            <Separator />
            <div className="flex gap-2 flex-wrap">
              {provider.status === 'pending' && (
                <>
                  <Button
                    onClick={() => onUpdateStatus(provider.id, 'approved')}
                    className="flex-1"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Approve Provider
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => onUpdateStatus(provider.id, 'rejected')}
                    className="flex-1"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </>
              )}
              
              {provider.status === 'approved' && (
                <Button
                  variant="outline"
                  onClick={() => onUpdateStatus(provider.id, 'suspended')}
                  className="flex-1"
                >
                  <AlertTriangle className="w-4 h-4 mr-2" />
                  Suspend Provider
                </Button>
              )}
              
              {provider.status === 'suspended' && (
                <Button
                  onClick={() => onUpdateStatus(provider.id, 'approved')}
                  className="flex-1"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Reactivate
                </Button>
              )}
              
              {provider.status === 'rejected' && (
                <Button
                  onClick={() => onUpdateStatus(provider.id, 'pending')}
                  className="flex-1"
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Review Again
                </Button>
              )}
            </div>
          </TabsContent>

          <TabsContent value="services" className="mt-6">
            <ProviderServices providerId={provider.id} showHeader={false} />
          </TabsContent>

          <TabsContent value="jobs" className="mt-6">
            <ProviderJobHistory 
              key={jobHistoryKey}
              providerId={provider.id} 
              onViewJob={(job) => setSelectedJob(job)} 
            />
          </TabsContent>

          <TabsContent value="availability" className="mt-6">
            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Weekly Schedule
              </h3>
              
              {loadingAvailability ? (
                <div className="space-y-2">
                  {[...Array(7)].map((_, i) => (
                    <div key={i} className="h-12 bg-muted/30 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : availability.length > 0 ? (
                <div className="space-y-2">
                  {availability.map((slot) => (
                    <div
                      key={slot.id}
                      className={`flex items-center justify-between p-3 rounded-lg border ${
                        slot.is_available ? 'bg-status-completed-bg/50' : 'bg-muted/50'
                      }`}
                    >
                      <span className="font-medium">{getDayName(slot.day_of_week)}</span>
                      <div className="flex items-center gap-2">
                        {slot.is_available ? (
                          <span className="text-sm">
                            {slot.start_time} - {slot.end_time}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">Unavailable</span>
                        )}
                        <Badge variant="outline" className={
                          slot.is_available 
                            ? 'bg-status-completed-bg text-status-completed'
                            : 'bg-muted text-muted-foreground'
                        }>
                          {slot.is_available ? 'Available' : 'Closed'}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No availability schedule configured</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Revenue Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">₹{totalEarnings.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">Total lifetime earnings</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Job Success Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">95%</div>
                    <p className="text-xs text-muted-foreground">Completion rate</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Avg Response Time</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">2.5h</div>
                    <p className="text-xs text-muted-foreground">Time to accept jobs</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Performance Insights
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-status-completed-bg/20 rounded-lg">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-status-completed" />
                      <span className="text-sm font-medium">High Customer Satisfaction</span>
                    </div>
                    <Badge variant="outline" className="bg-status-completed-bg text-status-completed">
                      Excellent
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-status-completed-bg/20 rounded-lg">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-status-completed" />
                      <span className="text-sm font-medium">Consistent Performance</span>
                    </div>
                    <Badge variant="outline" className="bg-status-completed-bg text-status-completed">
                      Stable
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-status-in-progress-bg/20 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-status-in-progress" />
                      <span className="text-sm font-medium">Room for Improvement</span>
                    </div>
                    <Badge variant="outline" className="bg-status-in-progress-bg text-status-in-progress">
                      Response Time
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Job Detail Modal */}
        <JobDetailModal
          job={selectedJob}
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          onUpdateStatus={handleJobStatusUpdate}
          onAssignProvider={handleJobProviderAssignment}
        />
      </DialogContent>
    </Dialog>
  );
};