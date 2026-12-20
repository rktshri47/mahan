import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useEffect, useState } from "react";
import { useSearchParams, Link } from "@/lib/router-compat";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle, Calendar, Clock, MapPin, Phone, Mail, ArrowRight, Shield, Info, IndianRupee, Receipt } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface BookingDetails {
  booking_reference: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  service_type: string;
  booking_date: string;
  booking_time: string;
  address: string;
  special_requirements?: string | null;
  status: string;
  provider_id: string | null;
  booking_charge: number | null;
  is_pro_member: boolean | null;
}

interface PaymentInfo {
  id: string;
  amount: number;
  payment_method: string;
  payment_status: string;
  paid_at: string | null;
  transaction_id?: string | null;
  created_at: string;
}

const BookingConfirmation = () => {
  const [searchParams] = useSearchParams();
  const bookingRef = searchParams.get('ref');
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookingData = async () => {
      if (!bookingRef) return;
      
      try {
        // Fetch booking details
        const { data: bookingData, error: bookingError } = await supabase
          .from('bookings')
          .select('*')
          .eq('booking_reference', bookingRef)
          .single();

        if (bookingError) {
          console.error('Error fetching booking:', bookingError);
          return;
        }

        setBooking(bookingData);

        // Fetch payment info if booking charge was paid
        if ((bookingData.booking_charge ?? 0) > 0 && bookingData.booking_charge_status === 'paid') {
          const { data: paymentData } = await supabase
            .from('payments')
            .select('*')
            .eq('booking_id', bookingData.id)
            .eq('payment_status', 'completed')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (paymentData) {
            setPaymentInfo(paymentData);
          }
        }
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBookingData();
  }, [bookingRef]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center">
              <p className="font-body text-muted-foreground">Loading booking details...</p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center">
              <h1 className="text-2xl font-heading font-bold text-foreground mb-4">
                Booking Not Found
              </h1>
              <p className="font-body text-muted-foreground mb-6">
                We couldn't find a booking with that reference number.
              </p>
              <Link to="/dashboard">
                <Button>View All Bookings</Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Success Header */}
          <div className="text-center mb-8 p-6 bg-linear-to-br from-primary-light to-accent-light rounded-lg border-2 border-primary">
            <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
              <CheckCircle className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-2">
              Booking Confirmed!
            </h1>
            <p className="text-lg font-body text-muted-foreground mb-3">
              Reference: <strong className="text-foreground">{booking.booking_reference}</strong>
            </p>
            <Badge variant="default" className="text-base px-4 py-1">
              {booking.is_pro_member ? 'Pro Member Booking' : 'Booking Charge Paid ✓'}
            </Badge>
          </div>

          {/* Provider Assignment Status - Only for admin-assigned bookings */}
          {booking.provider_id === null && (
            <Alert className="mb-6 border-2 border-accent bg-linear-to-br from-accent-light to-accent-light/50">
              <Shield className="h-5 w-5 text-accent" />
              <AlertTitle className="text-foreground font-heading font-semibold">Admin Assignment in Progress</AlertTitle>
              <AlertDescription className="font-body">
                <p className="text-sm text-muted-foreground mb-2">
                  Our team is finding the best provider for your location and requirements.
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="w-4 h-4 text-accent" />
                  <span>Expected update: <strong className="text-accent">2-4 hours</strong> (Maximum 24 hours guaranteed)</span>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Payment Confirmation Section */}
          <Card className="mb-8 border-2 border-primary shadow-lg">
            <CardHeader className="bg-linear-to-r from-primary-light to-accent-light border-b">
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Receipt className="w-5 h-5 text-primary" />
                Payment Confirmation
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              {/* Booking Charge Status */}
              <div className={`flex justify-between items-center p-4 rounded-lg border-2 ${
                booking.is_pro_member 
                  ? 'bg-linear-to-br from-accent-light to-primary-light border-accent' 
                  : 'bg-linear-to-br from-green-50 to-green-100 border-green-300'
              }`}>
                <div>
                  <p className="font-heading font-semibold text-foreground text-lg">
                    {booking.is_pro_member ? 'Pro Member - No Booking Charge' : 'Booking Charge Paid'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {paymentInfo ? `Payment Method: ${paymentInfo.payment_method === 'cash_on_delivery' ? 'Cash' : 'Online'}` : 'Online Payment'}
                  </p>
                  {paymentInfo?.transaction_id && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Transaction ID: {paymentInfo.transaction_id}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className={`text-3xl font-heading font-bold ${
                    booking.is_pro_member ? 'text-accent' : 'text-green-600'
                  }`}>
                    {booking.is_pro_member ? '₹0' : `₹${booking.booking_charge}`}
                  </p>
                  <CheckCircle className={`w-6 h-6 ml-auto mt-1 ${
                    booking.is_pro_member ? 'text-accent' : 'text-green-600'
                  }`} />
                </div>
              </div>

              {/* Final Payment Info */}
              <div className="flex justify-between items-center p-4 bg-linear-to-br from-accent-light to-primary-light rounded-lg border-2 border-accent">
                <div>
                  <p className="font-heading font-semibold text-foreground text-lg">Final Service Payment</p>
                  <p className="text-sm text-muted-foreground">Pay after service completion</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-heading font-semibold text-accent">To be confirmed</p>
                  <p className="text-xs text-muted-foreground">Cash or Online</p>
                </div>
              </div>

              {/* Timeline Info */}
              <Alert className="bg-background border-border">
                <Info className="h-4 w-4 text-primary" />
                <AlertDescription className="text-sm font-body">
                  Admin will review your request and provide final pricing within <strong className="text-primary">2-4 hours</strong>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          {/* Booking Details Card */}
          <Card className="mb-8 border-border">
            <CardHeader className="border-b bg-muted/30">
              <div className="flex items-center justify-between">
                <CardTitle className="text-foreground">Booking Details</CardTitle>
                <Badge variant="outline" className="capitalize text-primary border-primary">
                  {booking.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-4">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-primary-light border border-primary/20">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div>
                      <h3 className="font-heading font-semibold text-foreground text-sm mb-1">Service Date</h3>
                      <p className="font-body text-foreground">
                        {new Date(booking.booking_date).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-lg bg-accent-light border border-accent/20">
                    <div className="w-10 h-10 bg-accent rounded-full flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-accent-foreground" />
                    </div>
                    <div>
                      <h3 className="font-heading font-semibold text-foreground text-sm mb-1">Time Slot</h3>
                      <p className="font-body text-foreground">{booking.booking_time}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-lg bg-primary-light border border-primary/20">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div>
                      <h3 className="font-heading font-semibold text-foreground text-sm mb-1">Service Location</h3>
                      <p className="font-body text-foreground">{booking.address}</p>
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-4">
                  <div className="p-3 rounded-lg bg-muted border border-border">
                    <h3 className="font-heading font-semibold text-foreground text-sm mb-2">Service Type</h3>
                    <p className="font-body text-foreground">{booking.service_type}</p>
                  </div>

                  <div className="p-3 rounded-lg bg-muted border border-border">
                    <h3 className="font-heading font-semibold text-foreground text-sm mb-2">Contact Information</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-primary shrink-0" />
                        <p className="font-body text-foreground">{booking.customer_phone}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-primary shrink-0" />
                        <p className="font-body text-foreground text-sm break-all">{booking.customer_email}</p>
                      </div>
                    </div>
                  </div>

                  {booking.special_requirements && (
                    <div className="p-3 rounded-lg bg-muted border border-border">
                      <h3 className="font-heading font-semibold text-foreground text-sm mb-2">Special Requirements</h3>
                      <p className="font-body text-foreground text-sm">{booking.special_requirements}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card className="mb-8 bg-muted/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Info className="w-5 h-5 text-primary" />
                What Happens Next?
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-4 p-3 rounded-lg bg-background border-l-4 border-primary">
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-heading font-bold shrink-0">
                    1
                  </div>
                  <div className="flex-1">
                    <h4 className="font-heading font-semibold text-foreground mb-1">Provider Assignment & Pricing</h4>
                    <p className="font-body text-muted-foreground text-sm">
                      {booking.provider_id === null 
                        ? 'Admin will assign the best provider and confirm final pricing within 2-4 hours'
                        : 'Admin will review and confirm final pricing within 2-4 hours'
                      }
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-3 rounded-lg bg-background border-l-4 border-accent">
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center text-accent-foreground text-sm font-heading font-bold shrink-0">
                    2
                  </div>
                  <div className="flex-1">
                    <h4 className="font-heading font-semibold text-foreground mb-1">Confirmation Call</h4>
                    <p className="font-body text-muted-foreground text-sm">
                      Our team will call you to confirm the booking details and provide the final service cost
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-3 rounded-lg bg-background border-l-4 border-primary">
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-heading font-bold shrink-0">
                    3
                  </div>
                  <div className="flex-1">
                    <h4 className="font-heading font-semibold text-foreground mb-1">Service Delivery</h4>
                    <p className="font-body text-muted-foreground text-sm">
                      Our verified professional will arrive at your scheduled time to complete the service
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-3 rounded-lg bg-background border-l-4 border-accent">
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center text-accent-foreground text-sm font-heading font-bold shrink-0">
                    4
                  </div>
                  <div className="flex-1">
                    <h4 className="font-heading font-semibold text-foreground mb-1">Payment & Rating</h4>
                    <p className="font-body text-muted-foreground text-sm">
                      Pay the remaining amount after service completion and share your valuable feedback
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/dashboard">
              <Button variant="outline" className="w-full sm:w-auto">
                View All Bookings
              </Button>
            </Link>
            <Link to="/book-service">
              <Button className="w-full sm:w-auto">
                Book Another Service
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export const Route = createFileRoute("/booking-confirmation")({
  head: () => ({
    meta: [
      { title: "Booking confirmation | Mangal Hands" },
      { name: "description", content: "Your Mangal Hands booking details and status." },
      { property: "og:title", content: "Booking confirmation | Mangal Hands" },
      { property: "og:description", content: "Your Mangal Hands booking details and status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <ProtectedRoute>
      <BookingConfirmation />
    </ProtectedRoute>
  ),
});
