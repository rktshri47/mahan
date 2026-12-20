import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Calendar, 
  MapPin, 
  Clock, 
  IndianRupee,
  Star,
  User,
  Phone,
  Mail,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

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

interface ProviderJobHistoryProps {
  providerId: string;
  onViewJob?: (job: Job) => void;
}

export const ProviderJobHistory: React.FC<ProviderJobHistoryProps> = ({
  providerId,
  onViewJob
}) => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProviderJobs();
  }, [providerId]);

  const fetchProviderJobs = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          payment_method,
          payment_status,
          special_requirements,
          completion_notes,
          completion_photos,
          assigned_at,
          started_at,
          payment_confirmed_at
        `)
        .eq('provider_id', providerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setJobs(data || []);
    } catch (error) {
      console.error('Error fetching provider jobs:', error);
    } finally {
      setLoading(false);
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
          icon: Clock,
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

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-24 bg-muted/30 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>No jobs assigned yet</p>
      </div>
    );
  }

  const completedJobs = jobs.filter(job => job.status === 'completed');
  const activeJobs = jobs.filter(job => ['assigned', 'accepted', 'in_progress'].includes(job.status));
  const averageRating = completedJobs.reduce((sum, job) => sum + (job.customer_rating || 0), 0) / completedJobs.length || 0;

  return (
    <div className="space-y-4">
      {/* Job Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center p-3 rounded-lg bg-muted/30">
          <div className="text-lg font-semibold">{jobs.length}</div>
          <p className="text-xs text-muted-foreground">Total Jobs</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-muted/30">
          <div className="text-lg font-semibold">{activeJobs.length}</div>
          <p className="text-xs text-muted-foreground">Active Jobs</p>
        </div>
        <div className="text-center p-3 rounded-lg bg-muted/30">
          <div className="text-lg font-semibold flex items-center justify-center gap-1">
            <Star className="h-4 w-4 fill-current text-yellow-500" />
            {averageRating.toFixed(1)}
          </div>
          <p className="text-xs text-muted-foreground">Avg Rating</p>
        </div>
      </div>

      <Separator />

      {/* Job List */}
      <ScrollArea className="h-96">
        <div className="space-y-3">
          {jobs.map((job) => {
            const statusConfig = getStatusConfig(job.status);
            const StatusIcon = statusConfig.icon;
            
            return (
              <Card key={job.id} className="hover:shadow-card-hover transition-all duration-200">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-medium text-sm">{job.booking_reference}</h4>
                      <p className="text-xs text-muted-foreground">{job.service_type}</p>
                    </div>
                    <Badge variant="outline" className={statusConfig.color}>
                      <StatusIcon className="h-3 w-3 mr-1" />
                      {statusConfig.label}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{job.customer_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{job.booking_date} at {job.booking_time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm truncate">{job.address}</span>
                    </div>
                    {job.total_amount && (
                      <div className="flex items-center gap-2">
                        <IndianRupee className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">₹{job.total_amount.toLocaleString()}</span>
                      </div>
                    )}
                    {job.customer_rating && job.status === 'completed' && (
                      <div className="flex items-center gap-2">
                        <Star className="h-4 w-4 fill-current text-yellow-500" />
                        <span className="text-sm">{job.customer_rating}/5</span>
                        {job.customer_review && (
                          <span className="text-xs text-muted-foreground">"{job.customer_review}"</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-3 border-t">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onViewJob?.(job)}
                      className="w-full"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Job Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
};