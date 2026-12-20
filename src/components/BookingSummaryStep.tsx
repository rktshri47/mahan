import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Mail, 
  Phone, 
  FileText,
  CheckCircle2,
  Crown,
  IndianRupee,
  Edit2
} from 'lucide-react';
import { format } from 'date-fns';

interface BookingSummaryStepProps {
  serviceDetails: any;
  subServiceDetails: any;
  addressBookingData: any;
  isPro: boolean;
  bookingCharge: number;
  onConfirm: () => void;
  onBack: () => void;
  onEdit?: (step: number) => void;
}

export function BookingSummaryStep({
  serviceDetails,
  subServiceDetails,
  addressBookingData,
  isPro,
  bookingCharge,
  onConfirm,
  onBack,
  onEdit,
}: BookingSummaryStepProps) {
  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="text-center">
        <h2 className="text-3xl font-heading font-bold text-foreground mb-2">
          Review Your <span className="text-primary">Booking</span>
        </h2>
        <p className="text-lg font-body text-muted-foreground">
          Please review your booking details before confirming
        </p>
      </div>

      {/* Service Details */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center font-heading">
            <CheckCircle2 className="w-5 h-5 mr-2 text-primary" />
            Service Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <span className="text-3xl">{serviceDetails?.icon}</span>
              <div>
                <h3 className="font-heading font-semibold text-foreground">
                  {subServiceDetails?.name || serviceDetails?.title}
                </h3>
                <p className="text-sm font-body text-muted-foreground">
                  {serviceDetails?.title} Service
                </p>
                <Badge variant="outline" className="mt-2 bg-primary-light text-primary border-primary">
                  {subServiceDetails?.price_range || serviceDetails?.price_range}
                </Badge>
              </div>
            </div>
          </div>

          {subServiceDetails?.description && (
            <>
              <Separator />
              <p className="text-sm font-body text-muted-foreground">
                {subServiceDetails.description}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* Booking Information */}
      <Card className="shadow-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center font-heading">
              <Calendar className="w-5 h-5 mr-2 text-primary" />
              Booking Information
            </CardTitle>
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(3)}
                className="text-primary hover:text-primary-dark"
              >
                <Edit2 className="w-4 h-4 mr-1" />
                Edit
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-start space-x-3">
              <Calendar className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs font-body text-muted-foreground">Date</p>
                <p className="font-body font-semibold text-foreground">
                  {format(addressBookingData.date, 'EEEE, MMMM d, yyyy')}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Clock className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs font-body text-muted-foreground">Time Slot</p>
                <p className="font-body font-semibold text-foreground">
                  {addressBookingData.timeSlot}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 md:col-span-2">
              <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs font-body text-muted-foreground">Service Location</p>
                <p className="font-body font-semibold text-foreground">
                  {addressBookingData.address}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Details */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center font-heading">
            <User className="w-5 h-5 mr-2 text-primary" />
            Contact Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-start space-x-3">
              <User className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs font-body text-muted-foreground">Name</p>
                <p className="font-body font-semibold text-foreground">
                  {addressBookingData.fullName}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <Phone className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs font-body text-muted-foreground">Phone</p>
                <p className="font-body font-semibold text-foreground">
                  {addressBookingData.phone}
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 md:col-span-2">
              <Mail className="w-5 h-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-xs font-body text-muted-foreground">Email</p>
                <p className="font-body font-semibold text-foreground">
                  {addressBookingData.email}
                </p>
              </div>
            </div>
          </div>

          {addressBookingData.specialRequirements && (
            <>
              <Separator />
              <div className="flex items-start space-x-3">
                <FileText className="w-5 h-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-xs font-body text-muted-foreground mb-1">
                    Special Requirements
                  </p>
                  <p className="font-body text-foreground">
                    {addressBookingData.specialRequirements}
                  </p>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Pricing Summary */}
      <Card className="shadow-card border-2 border-primary">
        <CardHeader>
          <CardTitle className="flex items-center font-heading">
            <IndianRupee className="w-5 h-5 mr-2 text-primary" />
            Pricing Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isPro ? (
            <div className="flex items-center justify-between p-4 bg-linear-to-br from-primary-light to-accent-light rounded-lg">
              <div className="flex items-center space-x-2">
                <Crown className="w-5 h-5 text-primary" />
                <span className="font-body font-semibold text-foreground">
                  Pro Member - No Booking Charge
                </span>
              </div>
              <Badge className="bg-status-completed text-status-completed-bg">
                Free
              </Badge>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
              <span className="font-body font-semibold text-foreground">
                Booking Charge
              </span>
              <span className="font-heading font-bold text-foreground text-lg">
                ₹{bookingCharge}
              </span>
            </div>
          )}

          <Separator />

          <div className="p-4 bg-accent-light/50 rounded-lg">
            <p className="text-sm font-body text-muted-foreground mb-2">
              <strong>Payment Method:</strong> {addressBookingData.paymentMethod === 'cash_on_delivery' ? 'Cash on Delivery' : 'Online Payment'}
            </p>
            <p className="text-xs font-body text-muted-foreground">
              Final service charges will be discussed and agreed upon with the service provider before work begins.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack} size="lg">
          Go Back
        </Button>
        <Button onClick={onConfirm} size="lg" className="bg-primary hover:bg-primary-dark">
          Confirm Booking
        </Button>
      </div>
    </div>
  );
}
