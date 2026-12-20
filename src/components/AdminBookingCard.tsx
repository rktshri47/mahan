import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { 
  Calendar, 
  MapPin, 
  User,
  Eye,
  Phone, 
  Mail, 
  Clock,
  IndianRupee,
  Star,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  UserCheck
} from 'lucide-react';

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
  status: string;
  total_amount?: number;
  payment_method?: string;
  special_requirements?: string;
  provider_id?: string;
  assigned_at?: string;
  customer_rating?: number;
  customer_review?: string;
}

interface Provider {
  id: string;
  business_name: string;
  contact_email: string;
  average_rating: number;
}

interface AdminBookingCardProps {
  booking: Booking;
  approvedProviders: Provider[];
  onAssignProvider: (bookingId: string, providerId: string) => void;
  onUpdateStatus?: (bookingId: string, status: string) => void;
  onViewDetails?: () => void;
}

export const AdminBookingCard: React.FC<AdminBookingCardProps> = ({
  booking,
  approvedProviders,
  onAssignProvider,
  onUpdateStatus,
  onViewDetails
}) => {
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
          icon: UserCheck,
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
          icon: AlertCircle,
          label: 'In Progress'
        };
      case 'completed':
        return { 
          color: 'bg-status-completed-bg text-status-completed border-status-completed/30',
          icon: CheckCircle,
          label: 'Completed'
        };
      default:
        return { 
          color: 'bg-muted text-muted-foreground border-border',
          icon: Clock,
          label: status
        };
    }
  };

  const statusConfig = getStatusConfig(booking.status);
  const StatusIcon = statusConfig.icon;
  const assignedProvider = approvedProviders.find(p => p.id === booking.provider_id);

  return (
    <Card className="group hover:shadow-card-hover transition-all duration-300">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold">
              {booking.booking_reference}
            </CardTitle>
            <CardDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {new Date(booking.booking_date).toLocaleDateString()} at {booking.booking_time}
            </CardDescription>
          </div>
          <Badge variant="outline" className={statusConfig.color}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {statusConfig.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Customer Information */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
            Customer Details
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{booking.customer_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{booking.customer_phone}</span>
            </div>
            <div className="flex items-center gap-2 md:col-span-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{booking.customer_email}</span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Service Information */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
            Service Information
          </h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">{booking.service_type}</span>
              {booking.total_amount && (
                <div className="flex items-center gap-1">
                  <IndianRupee className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold">₹{booking.total_amount}</span>
                </div>
              )}
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
              <span className="text-sm text-muted-foreground">{booking.address}</span>
            </div>
            {booking.special_requirements && (
              <div className="flex items-start gap-2">
                <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5" />
                <span className="text-sm text-muted-foreground">{booking.special_requirements}</span>
              </div>
            )}
          </div>
        </div>

        {/* Provider Assignment */}
        {!booking.provider_id && booking.status === 'submitted' && (
          <>
            <Separator />
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Assign Provider
              </h4>
              <Select onValueChange={(providerId) => onAssignProvider(booking.id, providerId)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a provider" />
                </SelectTrigger>
                <SelectContent>
                  {approvedProviders.map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{provider.business_name}</span>
                        <div className="flex items-center gap-1 ml-2">
                          <Star className="h-3 w-3 fill-current text-yellow-500" />
                          <span className="text-xs">{provider.average_rating.toFixed(1)}</span>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        {/* Assigned Provider Info */}
        {assignedProvider && (
          <>
            <Separator />
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Assigned Provider
              </h4>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{assignedProvider.business_name}</p>
                  <p className="text-sm text-muted-foreground">{assignedProvider.contact_email}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-current text-yellow-500" />
                  <span className="text-sm font-medium">{assignedProvider.average_rating.toFixed(1)}</span>
                </div>
              </div>
              {booking.assigned_at && (
                <p className="text-xs text-muted-foreground">
                  Assigned on {new Date(booking.assigned_at).toLocaleString()}
                </p>
              )}
            </div>
          </>
        )}

        {/* Customer Feedback (for completed bookings) */}
        {booking.status === 'completed' && (booking.customer_rating || booking.customer_review) && (
          <>
            <Separator />
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                Customer Feedback
              </h4>
              <div className="space-y-2">
                {booking.customer_rating && (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= booking.customer_rating!
                              ? 'fill-current text-yellow-500'
                              : 'text-muted-foreground'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-medium">{booking.customer_rating}/5</span>
                  </div>
                )}
                {booking.customer_review && (
                  <blockquote className="text-sm text-muted-foreground italic border-l-2 border-primary/20 pl-3">
                    "{booking.customer_review}"
                  </blockquote>
                )}
              </div>
            </div>
          </>
        )}

        {/* Action Buttons */}
        {onUpdateStatus && booking.status !== 'completed' && booking.status !== 'cancelled' && (
          <>
            <Separator />
            <div className="flex gap-2">
              {booking.status === 'submitted' && !booking.provider_id && (
                <Button variant="outline" size="sm" disabled>
                  Awaiting Provider Assignment
                </Button>
              )}
              {booking.status === 'assigned' && (
                <Button 
                  size="sm" 
                  onClick={() => onUpdateStatus(booking.id, 'in_progress')}
                >
                  Mark In Progress
                </Button>
              )}
              {booking.status === 'in_progress' && (
                <Button 
                  size="sm" 
                  onClick={() => onUpdateStatus(booking.id, 'completed')}
                >
                  Mark Completed
                </Button>
              )}
            </div>
          </>
        )}

        {/* View Details Button */}
        {onViewDetails && (
          <>
            <Separator />
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={onViewDetails}
                className="w-full"
              >
                <Eye className="w-4 h-4 mr-2" />
                View Details
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};