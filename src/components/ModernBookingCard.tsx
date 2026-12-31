import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { format, parseISO } from 'date-fns';
import { StarRating } from "@/components/StarRating";
import { BookingTimeline } from "@/components/BookingTimeline";
import { PaymentDetails } from "@/components/PaymentDetails";  
import { EnhancedProviderCard } from "@/components/EnhancedProviderCard";
import { BookingChangeActions, type PendingReschedule } from "@/components/BookingChangeActions";
import { useNavigate } from '@/lib/router-compat';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  ChevronDown, 
  ChevronUp, 
  Star, 
  Activity,
  CreditCard,
  User,
  Building,
  Phone,
  Mail,
  MessageCircle,
  RefreshCw
} from "lucide-react";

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

interface ModernBookingCardProps {
  booking: Booking;
  onRateService?: (booking: Booking) => void;
  onPaymentChanged?: () => void;
  /** The customer's Mangal Hands Credit, usable to pay for this booking. */
  creditBalance?: number;
  /** A reschedule request for this booking that is waiting for the admin. */
  pendingReschedule?: PendingReschedule | null;
}

const getStatusConfig = (status: string) => {
  switch (status) {
    case 'submitted':
      return { 
        color: 'text-status-submitted bg-status-submitted-bg', 
        label: 'Submitted',
        progress: 20
      };
    case 'assigned':
      return { 
        color: 'text-status-assigned bg-status-assigned-bg', 
        label: 'Assigned', 
        progress: 40
      };
    case 'accepted':
      return { 
        color: 'text-status-accepted bg-status-accepted-bg', 
        label: 'Accepted', 
        progress: 60
      };
    case 'in_progress':
      return { 
        color: 'text-status-in-progress bg-status-in-progress-bg', 
        label: 'In Progress', 
        progress: 80
      };
    case 'completed':
      return { 
        color: 'text-status-completed bg-status-completed-bg', 
        label: 'Completed', 
        progress: 100
      };
    case 'cancelled':
      return { 
        color: 'text-status-cancelled bg-status-cancelled-bg', 
        label: 'Cancelled', 
        progress: 0
      };
    default:
      return { 
        color: 'text-muted-foreground bg-muted', 
        label: status.replace('_', ' '), 
        progress: 0
      };
  }
};

export function ModernBookingCard({ booking, onRateService, onPaymentChanged, creditBalance = 0, pendingReschedule = null }: ModernBookingCardProps) {
  const navigate = useNavigate();
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [providerOpen, setProviderOpen] = useState(false);

  const statusConfig = getStatusConfig(booking.status);

  const handleBookAgain = () => {
    const params = new URLSearchParams();
    if (booking.services?.id) {
      params.set('service', booking.services.id);
    }
    if (booking.sub_services?.id) {
      params.set('subservice', booking.sub_services.id);
    }
    navigate(`/book-service?${params.toString()}`);
  };

  return (
    <Card className="w-full shadow-card hover:shadow-card-hover transition-all duration-300 bg-card-gradient border-0 overflow-hidden">
      {/* Progress Bar */}
      <div className="h-1 bg-muted relative">
        <div 
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${statusConfig.progress}%` }}
        />
      </div>

      <CardHeader className="pb-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            <h3 className="text-xl font-heading font-bold text-foreground mb-1">
              {booking.service_type}
            </h3>
            <p className="text-sm text-muted-foreground font-mono">
              #{booking.booking_reference}
            </p>
          </div>
          <Badge className={`${statusConfig.color} border-0 font-medium px-3 py-1`}>
            {statusConfig.label}
          </Badge>
        </div>

        {/* Key Info Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="font-medium">{format(parseISO(booking.booking_date), 'MMM d, yyyy')}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <span className="font-medium">{booking.booking_time}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="font-medium truncate">{booking.address.split(',')[0]}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Quick Actions */}
        {booking.service_providers && (
          <div className="flex gap-2 flex-wrap">
            <Button 
              variant="outline" 
              size="sm"
              className="text-xs"
              onClick={() => window.open(`tel:${booking.service_providers?.contact_phone}`)}
            >
              <Phone className="w-3 h-3 mr-1" />
              Call
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              className="text-xs"
              onClick={() => window.open(`mailto:${booking.service_providers?.contact_email}`)}
            >
              <Mail className="w-3 h-3 mr-1" />
              Email
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              className="text-xs"
            >
              <MessageCircle className="w-3 h-3 mr-1" />
              Message
            </Button>
          </div>
        )}

        {/* Collapsible Sections */}
        <div className="space-y-3">
          {/* Timeline Section */}
          <Collapsible open={timelineOpen} onOpenChange={setTimelineOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-3 h-auto border border-border hover:bg-muted/50">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  <span className="font-medium">Progress Timeline</span>
                </div>
                {timelineOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 pb-3">
              <BookingTimeline booking={booking} />
            </CollapsibleContent>
          </Collapsible>

          {/* Payment Section */}
          <Collapsible open={paymentOpen} onOpenChange={setPaymentOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-3 h-auto border border-border hover:bg-muted/50">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-primary" />
                  <span className="font-medium">Payment Details</span>
                  {booking.total_amount && (
                    <Badge variant="secondary" className="ml-2">
                      ₹{booking.total_amount}
                    </Badge>
                  )}
                </div>
                {paymentOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 pb-3">
              <PaymentDetails booking={booking} subService={booking.sub_services} creditBalance={creditBalance} {...(onPaymentChanged ? { onPaymentChanged } : {})} />
            </CollapsibleContent>
          </Collapsible>

          {/* Provider Section */}
          {booking.service_providers && (
            <Collapsible open={providerOpen} onOpenChange={setProviderOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-3 h-auto border border-border hover:bg-muted/50">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-primary" />
                    <span className="font-medium">Service Provider</span>
                    <Badge variant="outline" className="ml-2">
                      {booking.service_providers.business_name}
                    </Badge>
                  </div>
                  {providerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="px-3 pb-3">
                <EnhancedProviderCard 
                  provider={booking.service_providers} 
                  assignedAt={booking.assigned_at}
                  showContactActions={false}
                />
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>

        {booking.status === 'cancelled' && booking.cancel_reason && (
          <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
            Cancelled: {booking.cancel_reason}
          </p>
        )}

        <BookingChangeActions
          booking={booking}
          pendingReschedule={pendingReschedule}
          onChanged={() => onPaymentChanged?.()}
        />

        {/* Rating Section */}
        {booking.status === 'completed' && !booking.customer_rating && (
          <div className="bg-linear-to-r from-primary/5 to-accent/5 border border-primary/20 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-primary mb-1">Rate this service</h4>
                <p className="text-sm text-muted-foreground">
                  Share your experience to help others
                </p>
              </div>
              <Button 
                onClick={() => onRateService?.(booking)}
                className="bg-primary hover:bg-primary-dark"
                size="sm"
              >
                <Star className="w-4 h-4 mr-1" />
                Rate Service
              </Button>
            </div>
          </div>
        )}

        {/* Book Again Button */}
        <Button 
          variant="outline"
          onClick={handleBookAgain}
          className="w-full shadow-soft hover:shadow-accent transition-all duration-300"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Book Again
        </Button>

        {booking.customer_rating && (
          <div className="bg-linear-to-r from-status-completed-bg to-status-completed-bg/50 border border-status-completed rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Building className="w-4 h-4 text-status-completed" />
              <span className="text-sm font-medium text-status-completed">You rated this service</span>
            </div>
            <div className="flex items-center gap-2">
              <StarRating rating={booking.customer_rating} readonly size="sm" />
              <span className="text-sm text-status-completed ml-2">
                {booking.customer_rating}/5 stars
              </span>
            </div>
            {booking.customer_review && (
              <p className="text-sm text-status-completed mt-2 italic">"{booking.customer_review}"</p>
            )}
          </div>
        )}

        {/* Special Requirements */}
        {booking.special_requirements && (
          <div className="bg-muted/50 rounded-lg p-3 border border-border">
            <h4 className="font-medium text-sm mb-1 text-foreground">Special Requirements</h4>
            <p className="text-sm text-muted-foreground">{booking.special_requirements}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}