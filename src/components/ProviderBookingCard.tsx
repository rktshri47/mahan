import React, { useState } from 'react';
import { amountStillDue } from "@/lib/refunds";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { StarRating } from "@/components/StarRating";
import { format, parseISO } from 'date-fns';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  ChevronDown, 
  ChevronUp, 
  Activity,
  CreditCard,
  User,
  Phone,
  Mail,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  PlayCircle,
  PauseCircle,
  Star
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
  address: string | null;
  status: string;
  special_requirements?: string | null;
  created_at: string;
  assigned_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  total_amount?: number | null;
  advance_amount?: number | null;
  advance_paid_at?: string | null;
  payment_status?: string | null;
  payment_method?: string | null;
  payment_confirmed_at?: string | null;
  customer_rating?: number;
  customer_review?: string;
  commission_amount?: number | null;
  commission_status?: string | null;
}

interface ProviderBookingCardProps {
  booking: Booking;
  onUpdateStatus?: (bookingId: string, status: string) => void;
  onCompleteWithPayment?: (booking: Booking) => void;
  onDecline?: (booking: Booking) => void;
  /** Set when the wallet rules stop this provider from accepting new jobs. */
  acceptBlockedReason?: string | null;
}

const commissionText = (booking: Booking): string => {
  if (booking.commission_status === 'waived') return 'No commission on this job';
  if (booking.commission_amount == null) return 'Commission: to be set by admin';
  const amount = `₹${booking.commission_amount.toLocaleString('en-IN')}`;
  return booking.commission_status === 'deducted'
    ? `Commission charged: ${amount}`
    : `Commission on completion: ${amount}`;
};

const formatAmount = (amount?: number | null) =>
  amount != null ? `₹${amount.toLocaleString('en-IN')}` : 'To be confirmed';

const getStatusConfig = (status: string) => {
  switch (status) {
    case 'assigned':
      return { 
        color: 'text-status-assigned bg-status-assigned-bg', 
        label: 'New Assignment',
        progress: 25,
        icon: AlertCircle
      };
    case 'accepted':
      return { 
        color: 'text-status-accepted bg-status-accepted-bg', 
        label: 'Accepted', 
        progress: 50,
        icon: CheckCircle2
      };
    case 'in_progress':
      return { 
        color: 'text-status-in-progress bg-status-in-progress-bg', 
        label: 'In Progress', 
        progress: 75,
        icon: PlayCircle
      };
    case 'completed':
      return { 
        color: 'text-status-completed bg-status-completed-bg', 
        label: 'Completed', 
        progress: 100,
        icon: CheckCircle2
      };
    default:
      return { 
        color: 'text-muted-foreground bg-muted', 
        label: status.replace('_', ' '), 
        progress: 0,
        icon: PauseCircle
      };
  }
};

export function ProviderBookingCard({ booking, onUpdateStatus, onCompleteWithPayment, onDecline, acceptBlockedReason }: ProviderBookingCardProps) {
  const [customerOpen, setCustomerOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const statusConfig = getStatusConfig(booking.status);
  const StatusIcon = statusConfig.icon;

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
            <div className="flex items-center gap-2 mb-2">
              <StatusIcon className="w-5 h-5 text-primary" />
              <h3 className="text-xl font-heading font-bold text-foreground">
                {booking.service_type}
              </h3>
              {booking.status === 'completed' && booking.customer_rating && (
                <div className="flex items-center gap-1 ml-2">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-medium text-yellow-600">{booking.customer_rating.toFixed(1)}</span>
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground font-mono">
              #{booking.booking_reference}
            </p>
          </div>
          <div className="flex flex-col gap-2 items-end">
            <Badge className={`${statusConfig.color} border-0 font-medium px-3 py-1`}>
              {statusConfig.label}
            </Badge>
            {booking.status === 'completed' && booking.customer_rating && (
              <Badge 
                className={`
                  ${booking.customer_rating >= 4 ? 'bg-green-100 text-green-800' : 
                    booking.customer_rating >= 3 ? 'bg-yellow-100 text-yellow-800' : 
                    'bg-red-100 text-red-800'} 
                  border-0 text-xs
                `}
              >
                {booking.customer_rating >= 4 ? 'Excellent' : 
                 booking.customer_rating >= 3 ? 'Good' : 'Needs Improvement'}
              </Badge>
            )}
          </div>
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
            <span className="font-medium truncate">{(booking.address ?? '').split(',')[0]}</span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{commissionText(booking)}</p>
        {booking.status === 'assigned' && acceptBlockedReason && (
          <p className="text-sm text-status-cancelled">Recharge your wallet to accept this job.</p>
        )}
        {/* Action Buttons */}
        <div className="flex gap-2 flex-wrap">
          {booking.status === 'assigned' && (
            <>
              <Button 
                size="sm" 
                onClick={() => onUpdateStatus?.(booking.id, 'accepted')}
                disabled={Boolean(acceptBlockedReason)}
                className="bg-status-accepted hover:bg-status-accepted/90"
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Accept Job
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => onDecline?.(booking)}
                className="border-status-cancelled text-status-cancelled hover:bg-status-cancelled-bg"
              >
                Decline
              </Button>
            </>
          )}
          {booking.status === 'accepted' && (
            <Button 
              size="sm"
              onClick={() => onUpdateStatus?.(booking.id, 'in_progress')}
              className="bg-status-in-progress hover:bg-status-in-progress/90"
            >
              <PlayCircle className="w-4 h-4 mr-1" />
              Start Work
            </Button>
          )}
          {booking.status === 'in_progress' && (
            <Button 
              size="sm"
              onClick={() => onCompleteWithPayment?.(booking)}
              className="bg-status-completed hover:bg-status-completed/90"
            >
              <CheckCircle2 className="w-4 h-4 mr-1" />
              Complete & Get Paid
            </Button>
          )}
        </div>

        {/* Collapsible Sections */}
        <div className="space-y-3">
          {/* Customer Information */}
          <Collapsible open={customerOpen} onOpenChange={setCustomerOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-3 h-auto border border-border hover:bg-muted/50">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  <span className="font-medium">Customer Details</span>
                  <Badge variant="outline" className="ml-2">
                    {booking.customer_name}
                  </Badge>
                </div>
                {customerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 pb-3">
              <div className="space-y-3">
                <div className="bg-muted/30 rounded-lg p-4">
                  <h4 className="font-medium mb-3">{booking.customer_name}</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Phone:</span>
                      <span className="text-sm font-medium">{booking.customer_phone}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Email:</span>
                      <span className="text-sm font-medium truncate">{booking.customer_email}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Address:</span>
                      <span className="text-sm font-medium text-right flex-1 ml-2">{booking.address}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="flex-1"
                    onClick={() => window.open(`tel:${booking.customer_phone}`)}
                  >
                    <Phone className="w-4 h-4 mr-1" />
                    Call Customer
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="flex-1"
                    onClick={() => window.open(`mailto:${booking.customer_email}`)}
                  >
                    <Mail className="w-4 h-4 mr-1" />
                    Email
                  </Button>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Payment Information */}
          <Collapsible open={paymentOpen} onOpenChange={setPaymentOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-3 h-auto border border-border hover:bg-muted/50">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-primary" />
                  <span className="font-medium">Payment & Earnings</span>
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
              <div className="space-y-3">
                <div className="bg-linear-to-r from-primary/5 to-accent/5 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm text-muted-foreground">Service Amount</span>
                      <p className="text-lg font-bold text-foreground">{formatAmount(booking.total_amount)}</p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Payment Method</span>
                      <p className="text-sm font-medium capitalize">{booking.payment_method?.replace('_', ' ') || 'Cash on Delivery'}</p>
                    </div>
                  </div>
                  
                  {booking.payment_status && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Payment Status</span>
                        <Badge 
                          className={booking.payment_status === 'completed' 
                            ? 'bg-status-completed text-status-completed-bg' 
                            : 'bg-status-in-progress text-status-in-progress-bg'
                          }
                        >
                          {booking.payment_status}
                        </Badge>
                      </div>
                      {booking.payment_confirmed_at && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Confirmed: {format(parseISO(booking.payment_confirmed_at), 'MMM d, yyyy HH:mm')}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {booking.status !== 'completed' && booking.status !== 'cancelled' && booking.payment_method === 'online' && booking.payment_status === 'completed' && (
                  <div className="bg-muted rounded-lg p-3">
                    <p className="text-sm text-foreground">
                      Paid online by the customer. Do not collect cash — your earning is added to your wallet when you complete the job.
                    </p>
                  </div>
                )}

                {booking.payment_method === 'cash_on_delivery' && booking.status === 'in_progress' && (
                  <div className="bg-status-in-progress-bg border border-status-in-progress rounded-lg p-3">
                    <h5 className="font-medium text-status-in-progress mb-1">Cash Collection Instructions</h5>
                    <p className="text-sm text-status-in-progress">
                      {booking.total_amount != null
                        ? `Collect ${formatAmount(amountStillDue(booking))} in cash from customer upon completion. `
                        : 'Collect the agreed amount in cash from customer upon completion. '}
                      Confirm payment received to complete the job.
                    </p>
                  </div>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Job Timeline */}
          <Collapsible open={timelineOpen} onOpenChange={setTimelineOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between p-3 h-auto border border-border hover:bg-muted/50">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  <span className="font-medium">Job Progress</span>
                </div>
                {timelineOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 pb-3">
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-status-submitted rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium">Job Submitted</p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseISO(booking.created_at), 'MMM d, yyyy HH:mm')}
                      </p>
                    </div>
                  </div>
                  
                  {booking.assigned_at && (
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-status-assigned rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium">Assigned to You</p>
                        <p className="text-xs text-muted-foreground">
                          {format(parseISO(booking.assigned_at), 'MMM d, yyyy HH:mm')}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {booking.started_at && (
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-status-in-progress rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium">Work Started</p>
                        <p className="text-xs text-muted-foreground">
                          {format(parseISO(booking.started_at), 'MMM d, yyyy HH:mm')}
                        </p>
                      </div>
                    </div>
                  )}
                  
                   {booking.completed_at && (
                     <div className="flex items-center gap-3">
                       <div className="w-2 h-2 bg-status-completed rounded-full"></div>
                       <div>
                         <p className="text-sm font-medium">Job Completed</p>
                         <p className="text-xs text-muted-foreground">
                           {format(parseISO(booking.completed_at), 'MMM d, yyyy HH:mm')}
                         </p>
                       </div>
                     </div>
                   )}
                   
                   {booking.customer_rating && (
                     <div className="flex items-center gap-3">
                       <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                       <div>
                         <p className="text-sm font-medium">Customer Review Submitted</p>
                         <p className="text-xs text-muted-foreground">
                           {booking.customer_rating} stars rating received
                         </p>
                       </div>
                     </div>
                   )}
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Customer Feedback & Rating - Only show for completed bookings */}
          {booking.status === 'completed' && (
            <Collapsible open={feedbackOpen} onOpenChange={setFeedbackOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-between p-3 h-auto border border-border hover:bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-primary" />
                    <span className="font-medium">Customer Feedback & Rating</span>
                    {booking.customer_rating && (
                      <Badge variant="secondary" className="ml-2 bg-yellow-100 text-yellow-800">
                        {booking.customer_rating} ★
                      </Badge>
                    )}
                  </div>
                  {feedbackOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="px-3 pb-3">
                <div className="space-y-3">
                  {booking.customer_rating ? (
                    <div className="bg-linear-to-r from-yellow-50 to-orange-50 rounded-lg p-4 border border-yellow-200">
                      <div className="flex items-center gap-3 mb-3">
                        <StarRating 
                          rating={booking.customer_rating} 
                          readonly={true} 
                          size="lg"
                        />
                        <span className="text-lg font-bold text-foreground">
                          {booking.customer_rating.toFixed(1)} / 5.0
                        </span>
                      </div>
                      
                      {booking.customer_review && (
                        <div className="mt-3 pt-3 border-t border-yellow-200">
                          <h5 className="font-medium text-sm mb-2 text-foreground">Customer Review:</h5>
                          <p className="text-sm text-muted-foreground italic leading-relaxed">
                            "{booking.customer_review}"
                          </p>
                        </div>
                      )}
                      
                      <div className="mt-3 pt-3 border-t border-yellow-200">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Customer: {booking.customer_name}</span>
                          <span>Service: {booking.service_type}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-muted/30 rounded-lg p-4 text-center">
                      <MessageCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Awaiting customer feedback and rating
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Customer will be able to rate this service after completion
                      </p>
                    </div>
                  )}
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>

        {/* Special Requirements */}
        {booking.special_requirements && (
          <div className="bg-muted/50 rounded-lg p-3 border border-border">
            <h4 className="font-medium text-sm mb-1 text-foreground flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-primary" />
              Special Requirements
            </h4>
            <p className="text-sm text-muted-foreground">{booking.special_requirements}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}