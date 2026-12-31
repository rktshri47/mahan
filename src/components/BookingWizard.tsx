import { useState, useEffect } from "react";
import { ChevronRight, ChevronLeft, Home, Loader2, Shield } from "lucide-react";
import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import ServiceSelector from "./ServiceSelector";
import SubServiceSelector from "./SubServiceSelector";
import PaymentSelector from "./PaymentSelector";
import AddressBookingDetailsStep from "./AddressBookingDetailsStep";
import ProviderShowcase from "./ProviderShowcase";
import { BookingChargeStep } from "./BookingChargeStep";
import { BookingReviewStep } from "./BookingReviewStep";
import { BookingSummaryStep } from "./BookingSummaryStep";
import { BookingSuccessAnimation } from "./BookingSuccessAnimation";
import { StepIndicator } from "./booking/StepIndicator";
import { BookingContextHeader } from "./booking/BookingContextHeader";
import { useMembership } from "@/hooks/useMembership";
import { useDraftBooking } from "@/hooks/useDraftBooking";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "@/contexts/LocationContext";
import { useProfile } from "@/hooks/useProfile";
import { useBookingSMS } from "@/hooks/useBookingSMS";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface BookingWizardProps {
  onBack: () => void;
}

interface Service {
  id: string;
  name: string;
  title: string;
}

interface SubService {
  id: string;
  name: string;
}

const BookingWizard = ({ onBack }: BookingWizardProps) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { locationData } = useLocation();
  const { profile } = useProfile();
  const { sendBookingConfirmation } = useBookingSMS();
  const { isPro, membership } = useMembership();
  const { saveDraft, loadDraft, clearDraft, hasDraft, promptResume } = useDraftBooking();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedService, setSelectedService] = useState<string>("");
  const [selectedSubService, setSelectedSubService] = useState<string>("");
  const [selectedProvider, setSelectedProvider] = useState<string>("");
  const [selectedPayment, setSelectedPayment] = useState<string>("");
  const [serviceDetails, setServiceDetails] = useState<Service | null>(null);
  const [subServiceDetails, setSubServiceDetails] = useState<SubService | null>(null);
  const [addressBookingData, setAddressBookingData] = useState<any>(null);
  const [bookingCharge, setBookingCharge] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingReference, setBookingReference] = useState<string>("");
  const [selectedProviderName, setSelectedProviderName] = useState<string>("");

  // 7-step flow: Service > Sub-Service > Details > Provider > Review > Payment > Confirmation
  const totalSteps = 7;
  const progress = (currentStep / totalSteps) * 100;

  // Check for draft booking on mount
  useEffect(() => {
    if (hasDraft) {
      const handlers = promptResume(
        () => {
          const draft = loadDraft();
          if (draft) {
            setCurrentStep(draft.currentStep);
            setSelectedService(draft.selectedService);
            setSelectedSubService(draft.selectedSubService);
            setAddressBookingData(draft.addressBookingData);
          }
        },
        () => {}
      );
      
      // Show toast with action buttons
      toast({
        title: "Resume Booking?",
        description: "You have an incomplete booking. Would you like to continue?",
      });
    }
  }, [hasDraft]);

  // Auto-save draft
  useEffect(() => {
    if (currentStep > 1 && (selectedService || addressBookingData)) {
      saveDraft({
        currentStep,
        selectedService,
        selectedSubService,
        addressBookingData,
      });
    }
  }, [currentStep, selectedService, selectedSubService, addressBookingData]);

  // Scroll to top whenever step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  // Handle URL parameter pre-selection
  useEffect(() => {
    const serviceParam = searchParams.get('service');
    const subServiceParam = searchParams.get('subservice');
    
    if (serviceParam && !selectedService) {
      setSelectedService(serviceParam);
      setCurrentStep(2);
    }
    
    if (subServiceParam && serviceParam && !selectedSubService) {
      setSelectedSubService(subServiceParam);
      setCurrentStep(3);
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchServiceDetails = async () => {
      if (selectedService) {
        const { data } = await supabase
          .from('services')
          .select('*')
          .eq('id', selectedService)
          .single();
        setServiceDetails(data);
      }
    };

    fetchServiceDetails();
  }, [selectedService]);

  useEffect(() => {
    const fetchSubServiceDetails = async () => {
      if (selectedSubService) {
        const { data } = await supabase
          .from('sub_services')
          .select('*')
          .eq('id', selectedSubService)
          .single();
        setSubServiceDetails(data);
      }
    };

    fetchSubServiceDetails();
  }, [selectedSubService]);

  const handleServiceSelect = (serviceId: string) => {
    setSelectedService(serviceId);
    setSelectedSubService(""); // Reset sub-service when service changes
    setSelectedProvider(""); // Reset provider when service changes
    setSelectedPayment(""); // Reset payment when service changes
    setCurrentStep(2);
  };

  const handleSubServiceSelect = (subServiceId: string) => {
    setSelectedSubService(subServiceId);
    setSelectedProvider(""); // Reset provider when sub-service changes
    setSelectedPayment(""); // Reset payment when sub-service changes
    setCurrentStep(3);
  };

  const handleAddressBookingSubmit = async (formData: any) => {
    console.log("Address booking form data:", formData);
    
    // Store all booking details including phone
    setAddressBookingData({
      ...formData,
      fullName: profile?.full_name || '',
      email: profile?.email || user?.email || '',
      phone: formData.phone || profile?.phone || ''
    });
    
    // Fetch booking charge for this service
    const { data, error } = await supabase
      .from('service_category_charges')
      .select('*')
      .eq('service_id', selectedService)
      .eq('is_active', true)
      .maybeSingle();
    
    if (data) {
      setBookingCharge(data.booking_charge);
    } else {
      setBookingCharge(0);
    }
    
    // Move to Provider Selection step (step 4)
    setCurrentStep(4);
  };

  const handleProviderSelect = async (providerId: string) => {
    setSelectedProvider(providerId);
    
    // Handle admin-assigned case
    if (providerId === 'admin-assigned') {
      setSelectedProviderName('Admin will assign best available provider');
      setCurrentStep(5);
      return;
    }
    
    // Fetch actual provider name
    const { data } = await supabase
      .from('service_providers')
      .select('business_name')
      .eq('id', providerId)
      .maybeSingle();
    
    if (data) {
      setSelectedProviderName(data.business_name);
    }
    
    setCurrentStep(5); // Move to Review step
  };

  const handleReviewContinue = () => {
    setCurrentStep(6); // Move to Payment step
  };

  /** Saves the booking and moves to the confirmation only once it has a reference. */
  const completeBooking = async () => {
    const saved = await processBooking(addressBookingData.paymentMethod || 'cash_on_delivery');
    if (!saved) return;
    clearDraft();
    setCurrentStep(7);
  };

  const handleBookingChargePayment = async () => {
    toast({ title: "Booking charge paid successfully!" });
    await completeBooking();
  };

  const handleBookingChargeContinue = async () => {
    // Pro members (and services without a charge) book without paying a charge
    await completeBooking();
  };

  const goToStep = (step: number) => {
    if (step > 0 && step <= totalSteps && step < currentStep) {
      setCurrentStep(step);
    }
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      // Phase 4: Add confirmation for payment step
      if (currentStep === 6) {
        const confirmBack = window.confirm(
          "Are you sure you want to go back? You can review your booking details again."
        );
        if (!confirmBack) return;
      }
      
      setCurrentStep(currentStep - 1);
      
      // Only clear data when going back from certain steps
      if (currentStep === 2) {
        setSelectedSubService("");
        setSelectedProvider("");
        setSelectedPayment("");
      } else if (currentStep === 3) {
        setAddressBookingData(null);
        setSelectedProvider("");
        setSelectedPayment("");
      } else if (currentStep === 5) {
        setSelectedProvider("");
      }
      // Note: Don't clear payment data when going back from step 6
    }
  };

  const getBreadcrumbs = () => {
    const breadcrumbs = [
      { label: "Service Category", active: currentStep === 1, completed: currentStep > 1 }
    ];
    
    if (selectedService && serviceDetails) {
      breadcrumbs.push({
        label: serviceDetails.title || "Sub-services",
        active: currentStep === 2,
        completed: currentStep > 2
      });
    }
    
    if (selectedSubService && subServiceDetails) {
      breadcrumbs.push({
        label: "Address & Details",
        active: currentStep === 3,
        completed: currentStep > 3
      });
    }

    if (addressBookingData) {
      breadcrumbs.push({
        label: "Available Providers",
        active: currentStep === 4,
        completed: currentStep > 4
      });
    }

    if (currentStep === 5) {
      breadcrumbs.push({
        label: "Review Booking",
        active: currentStep === 5,
        completed: false
      });
    }

    if (currentStep === 6) {
      breadcrumbs.push({
        label: "Payment",
        active: currentStep === 6,
        completed: currentStep > 6
      });
    }

    if (currentStep === 7) {
      breadcrumbs.push({
        label: "Confirmation",
        active: currentStep === 7,
        completed: false
      });
    }
    
    return breadcrumbs;
  };

  const processBooking = async (paymentMethod: string): Promise<boolean> => {
    try {
      setIsProcessing(true);
      
      if (!user) {
        toast({
          title: "Authentication Required",
          description: "Please log in to complete your booking.",
          variant: "destructive",
        });
        return false;
      }

      // Use phone from booking details or fallback to profile
      const customerPhone = addressBookingData.phone || profile?.phone || "";
      
      if (!customerPhone) {
        toast({
          title: "Phone Required",
          description: "Please provide a phone number for booking confirmations.",
          variant: "destructive",
        });
        return false;
      }

      const { data, error } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          service_id: selectedService || null,
          sub_service_id: selectedSubService || null,
          provider_id: selectedProvider === 'admin-assigned' ? null : selectedProvider,
          status: 'submitted',
          service_type: subServiceDetails?.name || serviceDetails?.title || '',
          booking_date: addressBookingData.date.toISOString().split('T')[0],
          booking_time: addressBookingData.timeSlot,
          address: addressBookingData.address || locationData?.address || '',
          city: addressBookingData.city || null,
          state: addressBookingData.state || null,
          postal_code: addressBookingData.pincode || null,
          special_requirements: addressBookingData.requirements || null,
          customer_name: addressBookingData.fullName || profile?.full_name || '',
          customer_email: addressBookingData.email || profile?.email || user.email || '',
          customer_phone: customerPhone,
          payment_method: paymentMethod,
          booking_charge: bookingCharge,
          // The database sets the charge, Pro status and whether the charge is paid.
          booking_charge_status: 'pending',
          is_pro_member: isPro
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating booking:', error);
        toast({
          title: "Booking Failed",
          description: "There was an error submitting your booking. Please try again.",
          variant: "destructive",
        });
        return false;
      }

      // Send SMS confirmation
      try {
        await sendBookingConfirmation({
          phone: customerPhone,
          customerName: addressBookingData.fullName || profile?.full_name || 'Customer',
          bookingReference: data.booking_reference,
          serviceType: subServiceDetails?.name || serviceDetails?.title || '',
          bookingDate: addressBookingData.date.toLocaleDateString(),
          bookingTime: addressBookingData.timeSlot,
          address: addressBookingData.address || locationData?.address || ''
        });
        console.log('SMS confirmation sent successfully');
      } catch (smsError) {
        console.error('SMS sending failed:', smsError);
      }

      // Set success state
      setBookingReference(data.booking_reference);
      return true;
      
    } catch (error) {
      console.error('Error:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Progress Header */}
      <div className="sticky top-0 bg-background/95 backdrop-blur-xs border-b z-10">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <Button 
              variant="ghost" 
              onClick={onBack}
              className="flex items-center gap-2"
            >
              <Home className="w-4 h-4" />
              Home
            </Button>
          </div>
          
          <Progress value={progress} className="mb-3" />
          
          {/* Enhanced Step Indicator */}
          <StepIndicator currentStep={currentStep} totalSteps={totalSteps} />
          
          {/* Admin Assignment Indicator Badge */}
          {selectedProvider === 'admin-assigned' && currentStep >= 4 && (
            <div className="mt-3 flex justify-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-linear-to-r from-accent-light to-accent-light/50 border-2 border-accent rounded-full shadow-xs">
                <Shield className="w-4 h-4 text-accent" />
                <span className="text-sm font-semibold text-accent">Admin-Assigned Booking</span>
                <Badge variant="outline" className="bg-accent text-accent-foreground border-accent text-xs">
                  Quality Guaranteed
                </Badge>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Booking Context Header - shows on all steps after service selection */}
        {currentStep > 2 && (serviceDetails || subServiceDetails) && (
          <BookingContextHeader 
            serviceDetails={serviceDetails}
            subServiceDetails={subServiceDetails}
          />
        )}

        {currentStep === 1 && (
          <div>
            <div className="text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
                Choose Your <span className="text-primary">Service Category</span>
              </h1>
              <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto">
                Select the main service category you need help with
              </p>
            </div>
            <ServiceSelector 
              selectedService={selectedService}
              onServiceSelect={handleServiceSelect}
            />
          </div>
        )}

        {currentStep === 2 && selectedService && (
          <div>
            <div className="text-center mb-8">
              <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
                Choose Your <span className="text-primary">{serviceDetails?.title || "Service"}</span> Service
              </h1>
              <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto">
                Select the specific service you need from our {serviceDetails?.title?.toLowerCase() || "service"} options
              </p>
            </div>
            
            <SubServiceSelector
              serviceId={selectedService}
              selectedSubService={selectedSubService}
              onSubServiceSelect={handleSubServiceSelect}
            />
            
            <div className="flex justify-between mt-8">
              <Button variant="outline" onClick={handlePrevious}>
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </div>
          </div>
        )}

        {currentStep === 3 && selectedService && selectedSubService && (
          <AddressBookingDetailsStep
            serviceDetails={serviceDetails}
            subServiceDetails={subServiceDetails}
            onFormSubmit={handleAddressBookingSubmit}
            onBack={handlePrevious}
          />
        )}

        {/* Step 4: Provider Selection */}
        {currentStep === 4 && selectedService && selectedSubService && addressBookingData && (
          <ProviderShowcase
            serviceId={selectedService}
            userAddress={addressBookingData.address || locationData?.address || ""}
            userCoordinates={
              addressBookingData.addressCoordinates || 
              (locationData ? { lat: locationData.latitude, lng: locationData.longitude } : undefined)
            }
            onBack={handlePrevious}
            onProviderSelect={handleProviderSelect}
          />
        )}

        {/* Step 5: Review Everything */}
        {currentStep === 5 && selectedService && selectedSubService && addressBookingData && selectedProvider && (
          <BookingReviewStep
            serviceDetails={serviceDetails}
            subServiceDetails={subServiceDetails}
            addressBookingData={addressBookingData}
            providerId={selectedProvider}
            bookingCharge={bookingCharge}
            isPro={isPro}
            onEdit={goToStep}
            onContinue={handleReviewContinue}
            onBack={handlePrevious}
          />
        )}

        {/* Step 6: Booking Charge Payment */}
        {currentStep === 6 && selectedService && selectedSubService && addressBookingData && selectedProvider && (
          <BookingChargeStep
            bookingCharge={bookingCharge}
            serviceId={selectedService}
            serviceName={subServiceDetails?.name || serviceDetails?.title || 'service'}
            isPro={isPro}
            totalSavings={bookingCharge}
            onPaymentSuccess={handleBookingChargePayment}
            onContinue={handleBookingChargeContinue}
            providerName={selectedProviderName}
          />
        )}

        {/* Step 7: Confirmation */}
        {currentStep === 7 && bookingReference && (
          <BookingSuccessAnimation
            bookingReference={bookingReference}
            serviceDetails={serviceDetails}
            subServiceDetails={subServiceDetails}
            addressBookingData={addressBookingData}
            onGoToDashboard={() => navigate('/dashboard')}
          />
        )}

        {/* Processing Overlay */}
        {isProcessing && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center z-50">
            <Card className="p-8 shadow-card-hover">
              <div className="flex flex-col items-center space-y-4">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
                <p className="text-lg font-heading font-semibold text-foreground">
                  Processing your booking...
                </p>
                <p className="text-sm font-body text-muted-foreground">
                  Please wait while we confirm your service request
                </p>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingWizard;
