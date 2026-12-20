import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Home, Calendar, MapPin, Clock, FileText, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from '@/lib/router-compat';
import Confetti from 'react-confetti';
import { useWindowSize } from '@/hooks/useWindowSize';

interface BookingSuccessAnimationProps {
  bookingReference: string;
  onGoToDashboard: () => void;
  serviceDetails?: any;
  subServiceDetails?: any;
  addressBookingData?: any;
}

export function BookingSuccessAnimation({
  bookingReference,
  onGoToDashboard,
  serviceDetails,
  subServiceDetails,
  addressBookingData,
}: BookingSuccessAnimationProps) {
  const [showConfetti, setShowConfetti] = useState(true);
  const { width, height } = useWindowSize();
  const navigate = useNavigate();

  useEffect(() => {
    // Stop confetti after 5 seconds
    const timer = setTimeout(() => {
      setShowConfetti(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      {showConfetti && (
        <Confetti
          width={width}
          height={height}
          recycle={false}
          numberOfPieces={500}
          gravity={0.3}
        />
      )}

      <Card className="max-w-2xl mx-auto shadow-card-hover border-2 border-primary animate-scale-in">
        <CardContent className="pt-12 pb-12">
          {/* Success Icon */}
          <div className="w-24 h-24 bg-status-completed rounded-full flex items-center justify-center mx-auto mb-6 animate-scale-in">
            <CheckCircle2 className="w-12 h-12 text-primary-foreground" />
          </div>

          {/* Success Message */}
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4 animate-fade-in">
              Booking Confirmed! 🎉
            </h2>
            
            <p className="text-lg font-body text-muted-foreground mb-6 animate-fade-in">
              Your service request has been successfully submitted
            </p>

            {/* Booking Reference */}
            <Card className="bg-primary-light border-primary mb-8 animate-fade-in">
              <CardContent className="pt-6 pb-6">
                <p className="text-sm font-body text-muted-foreground mb-2">
                  Booking Reference Number
                </p>
                <p className="text-2xl font-heading font-bold text-primary">
                  {bookingReference}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Booking Summary */}
          {(serviceDetails || subServiceDetails || addressBookingData) && (
            <Card className="mb-8 animate-fade-in">
              <CardContent className="pt-6 pb-6">
                <h3 className="text-lg font-heading font-semibold text-foreground mb-4">
                  Booking Summary
                </h3>
                <div className="space-y-3">
                  {subServiceDetails && (
                    <div className="flex items-start gap-3">
                      <FileText className="w-5 h-5 text-primary mt-0.5" />
                      <div>
                        <p className="text-sm font-body text-muted-foreground">Service</p>
                        <p className="text-base font-body font-semibold text-foreground">
                          {subServiceDetails.name}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {addressBookingData?.date && addressBookingData?.timeSlot && (
                    <>
                      <div className="flex items-start gap-3">
                        <Calendar className="w-5 h-5 text-primary mt-0.5" />
                        <div>
                          <p className="text-sm font-body text-muted-foreground">Date</p>
                          <p className="text-base font-body font-semibold text-foreground">
                            {new Date(addressBookingData.date).toLocaleDateString('en-IN', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <Clock className="w-5 h-5 text-primary mt-0.5" />
                        <div>
                          <p className="text-sm font-body text-muted-foreground">Time</p>
                          <p className="text-base font-body font-semibold text-foreground">
                            {addressBookingData.timeSlot}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                  
                  {addressBookingData?.address && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-primary mt-0.5" />
                      <div>
                        <p className="text-sm font-body text-muted-foreground">Location</p>
                        <p className="text-base font-body font-semibold text-foreground">
                          {addressBookingData.address}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* What Happens Next */}
          <Card className="bg-muted mb-8 animate-fade-in">
            <CardContent className="pt-6 pb-6">
              <h3 className="text-lg font-heading font-semibold text-foreground mb-4">
                What Happens Next?
              </h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Badge variant="secondary" className="mt-0.5">1</Badge>
                  <p className="text-sm font-body text-foreground">
                    <strong>SMS Confirmation:</strong> You'll receive booking details via SMS shortly
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <Badge variant="secondary" className="mt-0.5">2</Badge>
                  <p className="text-sm font-body text-foreground">
                    <strong>Provider Assignment:</strong> Our team will assign a verified service provider (2-4 hours)
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <Badge variant="secondary" className="mt-0.5">3</Badge>
                  <p className="text-sm font-body text-foreground">
                    <strong>Confirmation Call:</strong> We'll call to confirm final details and pricing
                  </p>
                </div>
                
                <div className="flex items-start gap-3">
                  <Badge variant="secondary" className="mt-0.5">4</Badge>
                  <p className="text-sm font-body text-foreground">
                    <strong>Service Delivery:</strong> Provider will arrive at scheduled time. Payment after completion
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 animate-fade-in">
            <Button
              onClick={() => navigate(`/booking-confirmation?ref=${bookingReference}`)}
              size="lg"
              className="w-full bg-primary hover:bg-primary-dark"
            >
              <FileText className="w-5 h-5 mr-2" />
              View Booking Details
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={onGoToDashboard}
                variant="outline"
                size="lg"
              >
                <Calendar className="w-5 h-5 mr-2" />
                My Bookings
              </Button>
              
              <Link to="/" className="w-full">
                <Button variant="outline" size="lg" className="w-full">
                  <Home className="w-5 h-5 mr-2" />
                  Home
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
