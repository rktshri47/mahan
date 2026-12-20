import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { 
  Calendar, 
  MapPin, 
  Clock, 
  IndianRupee,
  Star,
  User,
  Phone,
  Mail,
  FileText,
  Camera,
  CreditCard,
  CheckCircle,
  XCircle,
  AlertCircle,
  Building2,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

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

interface Provider {
  id: string;
  business_name: string;
  contact_email: string;
  contact_phone: string;
  average_rating: number | null;
  total_reviews: number | null;
}

interface JobDetailModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus?: (jobId: string, status: string) => void;
  onAssignProvider?: (jobId: string, providerId: string) => void;
  availableProviders?: Provider[];
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({
  job,
  isOpen,
  onClose,
  onUpdateStatus,
  onAssignProvider,
  availableProviders = []
}) => {
  const [assignedProvider, setAssignedProvider] = useState<Provider | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (job?.provider_id && isOpen) {
      fetchAssignedProvider();
    }
  }, [job?.provider_id, isOpen]);

  const fetchAssignedProvider = async () => {
    if (!job?.provider_id) return;
    
    try {
      const { data, error } = await supabase
        .from('service_providers')
        .select('*')
        .eq('id', job.provider_id)
        .single();

      if (error) throw error;
      setAssignedProvider(data);
    } catch (error) {
      console.error('Error fetching assigned provider:', error);
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'submitted':
        return { 
          color: 'bg-status-submitted-bg text-status-submitted border-status-submitted/30',
          icon: Clock,
          label: 'Submitted'
        };
      case 'assigned':
        return { 
          color: 'bg-status-assigned-bg text-status-assigned border-status-assigned/30',
          icon: AlertCircle,
          label: 'Assigned'
        };
      case 'accepted':
        return { 
          color: 'bg-status-accepted-bg text-status-accepted border-status-accepted/30',
          icon: CheckCircle,
          label: 'Accepted'
        };
      case 'in_progress':
        return { 
          color: 'bg-status-in-progress-bg text-status-in-progress border-status-in-progress/30',
          icon: RefreshCw,
          label: 'In Progress'
        };
      case 'completed':
        return { 
          color: 'bg-status-completed-bg text-status-completed border-status-completed/30',
          icon: CheckCircle,
          label: 'Completed'
        };
      case 'cancelled':
        return { 
          color: 'bg-status-cancelled-bg text-status-cancelled border-status-cancelled/30',
          icon: XCircle,
          label: 'Cancelled'
        };
      default:
        return { 
          color: 'bg-muted text-muted-foreground border-border',
          icon: Clock,
          label: status
        };
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    if (!job) return;
    
    setLoading(true);
    try {
      await onUpdateStatus?.(job.id, newStatus);
      toast.success(`Booking status updated to ${newStatus}`);
    } catch (error) {
      toast.error('Failed to update booking status');
    } finally {
      setLoading(false);
    }
  };

  const handleProviderAssignment = async (providerId: string) => {
    if (!job) return;
    
    setLoading(true);
    try {
      await onAssignProvider?.(job.id, providerId);
      toast.success('Provider assigned successfully');
      fetchAssignedProvider();
    } catch (error) {
      toast.error('Failed to assign provider');
    } finally {
      setLoading(false);
    }
  };

  if (!job) return null;

  const statusConfig = getStatusConfig(job.status);
  const StatusIcon = statusConfig.icon;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Booking #{job.booking_reference}
              </DialogTitle>
              <DialogDescription className="flex items-center gap-2 mt-1">
                <Clock className="h-4 w-4" />
                Created {new Date(job.created_at).toLocaleDateString()}
              </DialogDescription>
            </div>
            <Badge variant="outline" className={statusConfig.color}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {statusConfig.label}
            </Badge>
          </div>
        </DialogHeader>

        <Tabs defaultValue="details" className="mt-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="customer">Customer</TabsTrigger>
            <TabsTrigger value="provider">Provider</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6 mt-6">
            {/* Service Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Service Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Service Type</label>
                    <p className="text-sm mt-1">{job.service_type}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Booking Date & Time</label>
                    <p className="text-sm mt-1">{job.booking_date} at {job.booking_time}</p>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium text-muted-foreground">Address</label>
                    <div className="flex items-start gap-2 mt-1">
                      <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                      <p className="text-sm">{job.address}</p>
                    </div>
                  </div>
                  {job.special_requirements && (
                    <div className="md:col-span-2">
                      <label className="text-sm font-medium text-muted-foreground">Special Requirements</label>
                      <p className="text-sm mt-1 p-2 bg-muted/30 rounded-md">{job.special_requirements}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Payment Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Payment Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Amount</label>
                    <p className="text-lg font-semibold mt-1">
                      {job.total_amount ? `₹${job.total_amount.toLocaleString()}` : 'Not set'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Payment Method</label>
                    <p className="text-sm mt-1 capitalize">{job.payment_method?.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Payment Status</label>
                    <Badge variant="outline" className="mt-1 capitalize">
                      {job.payment_status}
                    </Badge>
                  </div>
                </div>
                {job.payment_confirmed_at && (
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Payment Confirmed</label>
                    <p className="text-sm mt-1">{new Date(job.payment_confirmed_at).toLocaleString()}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Completion Details */}
            {job.status === 'completed' && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CheckCircle className="h-5 w-5" />
                    Completion Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {job.completion_notes && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Completion Notes</label>
                      <p className="text-sm mt-1 p-2 bg-muted/30 rounded-md">{job.completion_notes}</p>
                    </div>
                  )}
                  {job.customer_rating && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Customer Rating & Review</label>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-current text-yellow-500" />
                          <span className="font-medium">{job.customer_rating}/5</span>
                        </div>
                        {job.customer_review && (
                          <span className="text-sm text-muted-foreground">"{job.customer_review}"</span>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="customer" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Customer Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Name</label>
                    <p className="text-sm mt-1">{job.customer_name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <div className="flex items-center gap-2 mt-1">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm">{job.customer_email}</p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Phone</label>
                    <div className="flex items-center gap-2 mt-1">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <p className="text-sm">{job.customer_phone}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="provider" className="space-y-6 mt-6">
            {assignedProvider ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Assigned Provider
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Business Name</label>
                      <p className="text-sm mt-1 font-medium">{assignedProvider.business_name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Rating</label>
                      <div className="flex items-center gap-1 mt-1">
                        <Star className="h-4 w-4 fill-current text-yellow-500" />
                        <span className="text-sm font-medium">{(assignedProvider.average_rating ?? 0).toFixed(1)}/5</span>
                        <span className="text-xs text-muted-foreground">({assignedProvider.total_reviews} reviews)</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Contact Email</label>
                      <p className="text-sm mt-1">{assignedProvider.contact_email}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Contact Phone</label>
                      <p className="text-sm mt-1">{assignedProvider.contact_phone}</p>
                    </div>
                  </div>
                  {job.assigned_at && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground">Assigned At</label>
                      <p className="text-sm mt-1">{new Date(job.assigned_at).toLocaleString()}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Assign Provider
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">No provider assigned yet. Select a provider from the list below:</p>
                  <div className="space-y-2">
                    {availableProviders.map((provider) => (
                      <div key={provider.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{provider.business_name}</p>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Star className="h-3 w-3 fill-current text-yellow-500" />
                            {(provider.average_rating ?? 0).toFixed(1)} ({provider.total_reviews} reviews)
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleProviderAssignment(provider.id)}
                          disabled={loading}
                        >
                          Assign
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="timeline" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Booking Timeline
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-primary rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium">Booking Created</p>
                      <p className="text-xs text-muted-foreground">{new Date(job.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                  
                  {job.assigned_at && (
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium">Provider Assigned</p>
                        <p className="text-xs text-muted-foreground">{new Date(job.assigned_at).toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                  
                  {job.started_at && (
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium">Service Started</p>
                        <p className="text-xs text-muted-foreground">{new Date(job.started_at).toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                  
                  {job.completed_at && (
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-status-completed rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium">Service Completed</p>
                        <p className="text-xs text-muted-foreground">{new Date(job.completed_at).toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                  
                  {job.payment_confirmed_at && (
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-status-completed rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium">Payment Confirmed</p>
                        <p className="text-xs text-muted-foreground">{new Date(job.payment_confirmed_at).toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Admin Actions */}
        <Separator className="my-4" />
        <div className="flex gap-2 flex-wrap">
          {job.status === 'submitted' && (
            <Button onClick={() => handleStatusUpdate('assigned')} disabled={loading}>
              Assign Provider
            </Button>
          )}
          {job.status === 'assigned' && (
            <Button onClick={() => handleStatusUpdate('accepted')} disabled={loading}>
              Mark as Accepted
            </Button>
          )}
          {job.status === 'accepted' && (
            <Button onClick={() => handleStatusUpdate('in_progress')} disabled={loading}>
              Mark as In Progress
            </Button>
          )}
          {job.status === 'in_progress' && (
            <Button onClick={() => handleStatusUpdate('completed')} disabled={loading}>
              Mark as Completed
            </Button>
          )}
          {!['completed', 'cancelled'].includes(job.status) && (
            <Button 
              variant="outline" 
              onClick={() => handleStatusUpdate('cancelled')} 
              disabled={loading}
            >
              Cancel Booking
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};