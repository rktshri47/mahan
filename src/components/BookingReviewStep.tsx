import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Calendar, Clock, MapPin, User, Mail, Phone, FileText, Edit, Info, Shield, CheckCircle, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from "@/integrations/supabase/client";

interface BookingReviewStepProps {
  serviceDetails: any;
  subServiceDetails: any;
  addressBookingData: any;
  providerId: string;
  bookingCharge: number;
  isPro: boolean;
  onEdit: (step: number) => void;
  onContinue: () => void;
  onBack: () => void;
}

export function BookingReviewStep({
  serviceDetails,
  subServiceDetails,
  addressBookingData,
  providerId,
  bookingCharge,
  isPro,
  onEdit,
  onContinue,
  onBack,
}: BookingReviewStepProps) {
  const [providerName, setProviderName] = React.useState<string>("Selected Provider");

  React.useEffect(() => {
    const fetchProvider = async () => {
      if (providerId === 'admin-assigned') {
        setProviderName('Admin will assign best available provider');
        return;
      }

      if (providerId) {
        const { data } = await supabase
          .from('service_providers')
          .select('business_name')
          .eq('id', providerId)
          .single();
        
        if (data) {
          setProviderName(data.business_name);
        }
      }
    };
    fetchProvider();
  }, [providerId]);
  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-heading font-bold text-foreground mb-2">
          Review Your Booking
        </h2>
        <p className="text-lg font-body text-muted-foreground">
          Please verify all details before proceeding to payment
        </p>
      </div>

      {/* Service Summary */}
      <Card className="shadow-card">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-xl font-heading font-semibold text-foreground">Service Details</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(1)}
              className="text-primary hover:text-primary-dark"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary-light rounded-full flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Service Category</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {serviceDetails?.title || serviceDetails?.name}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-accent-light rounded-full flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Selected Service</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {subServiceDetails?.name}
                </p>
                {subServiceDetails?.description && (
                  <p className="text-sm font-body text-muted-foreground mt-1">
                    {subServiceDetails.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Schedule & Location */}
      <Card className="shadow-card">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-xl font-heading font-semibold text-foreground">Schedule & Location</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(3)}
              className="text-primary hover:text-primary-dark"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary-light rounded-full flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Booking Date</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {addressBookingData?.date ? format(new Date(addressBookingData.date), 'EEEE, MMMM dd, yyyy') : 'Not set'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-accent-light rounded-full flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Time Slot</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {addressBookingData?.timeSlot || 'Not set'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary-light rounded-full flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Service Location</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {addressBookingData?.address || 'Not set'}
                </p>
              </div>
            </div>

          {addressBookingData?.requirements && (
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-accent-light rounded-full flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-accent" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-body text-muted-foreground">Special Requirements</p>
                  <p className="text-base font-body text-foreground">
                    {addressBookingData.requirements}
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Provider Information */}
      <Card className="shadow-card">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-xl font-heading font-semibold text-foreground">Selected Provider</h3>
            {providerId !== 'admin-assigned' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onEdit(4)}
                className="text-primary hover:text-primary-dark"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
            )}
          </div>
          
          {providerId === 'admin-assigned' ? (
            <Alert className="bg-linear-to-br from-accent-light to-accent-light/50 border-2 border-accent">
              <Shield className="h-5 w-5 text-accent" />
              <AlertDescription className="font-body">
                <div className="space-y-4">
                  {/* Header */}
                  <div>
                    <strong className="text-foreground text-base block mb-1">✓ Admin Assignment Confirmed</strong>
                    <p className="text-sm text-muted-foreground">
                      Our admin team will carefully select and assign the best available provider for your area.
                    </p>
                  </div>

                  {/* Timeline Section */}
                  <div className="bg-background/80 rounded-lg p-3 border border-border">
                    <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1">
                      <Clock className="w-4 h-4 text-accent" />
                      Expected Timeline:
                    </p>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p>• Business hours (9 AM - 6 PM): <strong className="text-accent">1-2 hours</strong></p>
                      <p>• After hours: <strong className="text-accent">2-4 hours</strong></p>
                      <p>• Maximum time: <strong className="text-accent">24 hours guaranteed</strong></p>
                    </div>
                  </div>

                  {/* What to Expect */}
                  <div className="bg-background/80 rounded-lg p-3 border border-border">
                    <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1">
                      <CheckCircle className="w-4 h-4 text-primary" />
                      What to Expect:
                    </p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li className="flex items-start gap-1.5">
                        <span className="text-primary font-bold mt-0.5">1.</span>
                        <span>Booking confirmation email sent immediately</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-primary font-bold mt-0.5">2.</span>
                        <span>Admin reviews your requirements and finds the perfect match</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-primary font-bold mt-0.5">3.</span>
                        <span>Provider assigned and notified</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-primary font-bold mt-0.5">4.</span>
                        <span>You receive provider details via email & SMS</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-primary font-bold mt-0.5">5.</span>
                        <span>Provider contacts you to confirm service timing</span>
                      </li>
                    </ul>
                  </div>

                  {/* Quality Guarantee Badge */}
                  <div className="flex items-center justify-center gap-2 bg-primary-light rounded-lg p-2 border border-primary">
                    <Shield className="w-4 h-4 text-primary" />
                    <span className="text-xs font-semibold text-primary">100% Quality Guaranteed</span>
                  </div>

                  {/* Change Option */}
                  <div className="pt-2 border-t border-border">
                    <button
                      onClick={() => onEdit(4)}
                      className="text-xs text-primary hover:text-primary-dark hover:underline flex items-center gap-1"
                    >
                      <Edit className="w-3 h-3" />
                      Change to Self-Selection
                    </button>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-light rounded-full flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-base font-heading font-semibold text-foreground">
                  {providerName}
                </p>
                <p className="text-sm font-body text-muted-foreground">
                  Professional Service Provider
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card className="shadow-card">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between mb-4">
            <h3 className="text-xl font-heading font-semibold text-foreground">Contact Information</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(3)}
              className="text-primary hover:text-primary-dark"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary-light rounded-full flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Full Name</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {addressBookingData?.fullName || 'Not provided'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-accent-light rounded-full flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Phone Number</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {addressBookingData?.phone || 'Not provided'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-primary-light rounded-full flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body text-muted-foreground">Email Address</p>
                <p className="text-base font-heading font-semibold text-foreground">
                  {addressBookingData?.email || 'Not provided'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Next Step Information */}
      <Alert className="bg-linear-to-r from-accent-light to-primary-light border-2 border-accent">
        <ArrowRight className="h-5 w-5 text-accent" />
        <AlertDescription className="font-body">
          <strong className="text-foreground text-base block mb-1">Next Step: Secure Your Booking</strong>
          <p className="text-sm text-muted-foreground">
            {isPro ? (
              <>As a <strong className="text-accent">Pro Member</strong>, you'll proceed directly to confirmation (No booking charge required)</>
            ) : (
              <>Proceed to payment to complete your booking with a one-time booking charge of <strong className="text-primary">₹{bookingCharge}</strong></>
            )}
          </p>
        </AlertDescription>
      </Alert>

      {/* Action Buttons */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack} size="lg">
          ← Back
        </Button>
        <Button onClick={onContinue} size="lg" className="bg-primary hover:bg-primary-dark">
          Continue to Payment →
        </Button>
      </div>
    </div>
  );
}
