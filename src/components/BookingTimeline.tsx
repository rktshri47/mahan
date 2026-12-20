import { CheckCircle, Circle, Clock, User, CreditCard } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

interface TimelineStep {
  status: string;
  label: string;
  icon: React.ReactNode;
  completed: boolean;
  timestamp?: string | null | undefined;
  description?: string | null;
}

interface BookingTimelineProps {
  booking: {
    status: string;
    created_at: string;
    assigned_at?: string | null;
    started_at?: string | null;
    completed_at?: string | null;
    payment_status?: string | null;
  };
}

export function BookingTimeline({ booking }: BookingTimelineProps) {
  const getTimelineSteps = (): TimelineStep[] => {
    const steps: TimelineStep[] = [
      {
        status: 'submitted',
        label: 'Booking Submitted',
        icon: <Circle className="w-4 h-4" />,
        completed: true,
        timestamp: booking.created_at,
        description: 'Your booking request has been received'
      },
      {
        status: 'assigned',
        label: 'Provider Assigned',
        icon: <User className="w-4 h-4" />,
        completed: booking.status !== 'submitted',
        timestamp: booking.assigned_at,
        description: 'A service provider has been assigned to your booking'
      },
      {
        status: 'in_progress',
        label: 'Work Started',
        icon: <Clock className="w-4 h-4" />,
        completed: ['in_progress', 'completed'].includes(booking.status),
        timestamp: booking.started_at,
        description: 'Service provider has started working on your request'
      },
      {
        status: 'completed',
        label: 'Work Completed',
        icon: <CheckCircle className="w-4 h-4" />,
        completed: booking.status === 'completed',
        timestamp: booking.completed_at,
        description: 'Service has been completed successfully'
      }
    ];

    // Add payment step if payment information is available
    if (booking.payment_status) {
      steps.push({
        status: 'paid',
        label: 'Payment',
        icon: <CreditCard className="w-4 h-4" />,
        completed: booking.payment_status === 'completed',
        description: `Payment ${booking.payment_status}`
      });
    }

    return steps;
  };

  const steps = getTimelineSteps();

  return (
    <div className="space-y-4">
      <h4 className="font-semibold text-foreground">Booking Progress</h4>
      <div className="relative">
        {steps.map((step, index) => (
          <div key={step.status} className="flex items-start gap-3 pb-4 last:pb-0">
            {/* Timeline line */}
            {index < steps.length - 1 && (
              <div 
                className={`absolute left-2 top-8 w-0.5 h-8 ${
                  step.completed ? 'bg-primary' : 'bg-border'
                }`} 
              />
            )}
            
            {/* Icon */}
            <div 
              className={`relative z-10 flex items-center justify-center w-5 h-5 rounded-full border-2 ${
                step.completed 
                  ? 'bg-primary border-primary text-primary-foreground' 
                  : 'bg-background border-border text-muted-foreground'
              }`}
            >
              {step.completed ? (
                <CheckCircle className="w-3 h-3" />
              ) : (
                <Circle className="w-3 h-3" />
              )}
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className={`font-medium ${step.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {step.label}
                </p>
                {step.completed && (
                  <Badge variant="secondary" className="text-xs">
                    Completed
                  </Badge>
                )}
              </div>
              
              {step.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {step.description}
                </p>
              )}
              
              {step.timestamp && (
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(step.timestamp), 'MMM d, yyyy h:mm a')}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}