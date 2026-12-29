import { createFileRoute } from "@tanstack/react-router";

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft } from 'lucide-react';
import Header from '@/components/Header';
import { LocationInput } from '@/components/LocationInput';
import { PhotoUpload } from '@/components/PhotoUpload';
import { ProviderKycDocuments } from '@/components/ProviderKycDocuments';
import { visibleEmail } from '@/lib/profile';

interface Service {
  id: string;
  name: string;
  title: string;
  description: string;
}

const ProviderRegistration = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [existingApplication, setExistingApplication] = useState<{ business_name: string; status: string } | null>(null);
  const [checkingApplication, setCheckingApplication] = useState(true);

  // One application per account: show its status instead of a second form
  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from('service_providers')
      .select('business_name, status')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setExistingApplication(data);
        setCheckingApplication(false);
      });
    return () => {
      active = false;
    };
  }, [user]);
  const [formData, setFormData] = useState({
    businessName: '',
    contactPhone: '',
    contactEmail: visibleEmail(user?.email) ?? '',
    description: '',
    experienceYears: '',
    selectedServices: [] as string[],
    agreedToTerms: false,
    profilePhotoUrl: null as string | null,
    address: '',
    city: '',
    state: '',
    coordinates: null as { lat: number; lng: number } | null,
    serviceRadius: 10,
  });

  // Fetch available services from database
  useEffect(() => {
    const fetchServices = async () => {
      try {
        setServicesLoading(true);
        const { data, error } = await supabase
          .from('services')
          .select('id, name, title, description')
          .eq('is_active', true)
          .order('name');
        
        if (error) {
          throw error;
        }
        
        setServices(data || []);
      } catch (error: any) {
        console.error('Error fetching services:', error);
        toast({
          title: "Error loading services",
          description: "Failed to load available services. Please refresh the page.",
          variant: "destructive",
        });
      } finally {
        setServicesLoading(false);
      }
    };

    fetchServices();
  }, [toast]);

  const handleServiceToggle = (serviceId: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      selectedServices: checked
        ? [...prev.selectedServices, serviceId]
        : prev.selectedServices.filter(id => id !== serviceId)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to register as a provider.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.agreedToTerms) {
      toast({
        title: "Terms required",
        description: "Please agree to the terms and conditions.",
        variant: "destructive",
      });
      return;
    }

    if (servicesLoading) {
      toast({
        title: "Services loading",
        description: "Please wait for services to finish loading.",
        variant: "destructive",
      });
      return;
    }

    if (services.length === 0) {
      toast({
        title: "No services available",
        description: "No services are currently available. Please contact support.",
        variant: "destructive",
      });
      return;
    }

    if (formData.selectedServices.length === 0) {
      toast({
        title: "Services required",
        description: "Please select at least one service you can provide.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.address || !formData.city || !formData.state || !formData.coordinates) {
      toast({
        title: "Location required",
        description: "Please provide your complete service location.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { error: providerError } = await supabase.rpc('submit_provider_application', {
        p_profile: {
          business_name: formData.businessName,
          contact_phone: formData.contactPhone,
          contact_email: formData.contactEmail,
          description: formData.description,
          experience_years: parseInt(formData.experienceYears) || 0,
          profile_photo_url: formData.profilePhotoUrl,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          coordinates: formData.coordinates,
          service_radius: formData.serviceRadius,
          latitude: formData.coordinates.lat,
          longitude: formData.coordinates.lng,
        },
        p_services: formData.selectedServices,
        p_terms: formData.agreedToTerms,
      });
      if (providerError) throw providerError;

      toast({
        title: "Application submitted!",
        description: "Your application is under review. Check your provider dashboard for the decision.",
      });

      navigate('/provider');

    } catch (error: any) {
      console.error('Error registering provider:', error);
      toast({
        title: "Registration failed",
        description: error?.code === '23505'
          ? "You have already submitted a provider application from this account."
          : error.message || "Failed to submit your provider application. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (checkingApplication) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-16 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
        </div>
      </div>
    );
  }

  if (existingApplication) {
    const statusText: Record<string, string> = {
      pending: 'Your application is under review. We will let you know once it is approved.',
      approved: 'Your application is approved. You can manage your jobs from the provider dashboard.',
      rejected: 'Your application was not approved. Open the dashboard to see the note and update your profile.',
      suspended: 'Your provider account is suspended. Please contact us for help.',
    };
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">You have already applied</CardTitle>
                <CardDescription>
                  {existingApplication.business_name} — {statusText[existingApplication.status] ?? `Status: ${existingApplication.status}`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => navigate('/provider')}>Go to provider dashboard</Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => navigate('/')}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Become a Service Provider</CardTitle>
              <CardDescription>
                Join our platform and start offering your services to customers in your area.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="rounded-lg bg-muted/40 p-4 text-sm space-y-2">
                  <p>Apply → Admin review → Complete your setup → Receive jobs.</p>
                  <p>KYC is optional at joining. To accept new jobs, keep the admin-set minimum in your wallet (normally ₹1,000). The admin sets a fixed commission per job, charged only on completion.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="businessName">Business Name *</Label>
                    <Input
                      id="businessName"
                      type="text"
                      value={formData.businessName}
                      onChange={(e) => setFormData(prev => ({ ...prev, businessName: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="experienceYears">Years of Experience</Label>
                    <Input
                      id="experienceYears"
                      type="number"
                      min="0"
                      max="50"
                      value={formData.experienceYears}
                      onChange={(e) => setFormData(prev => ({ ...prev, experienceYears: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contactPhone">Contact Phone *</Label>
                    <Input
                      id="contactPhone"
                      type="tel"
                      value={formData.contactPhone}
                      onChange={(e) => setFormData(prev => ({ ...prev, contactPhone: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contactEmail">Contact Email *</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      value={formData.contactEmail}
                      onChange={(e) => setFormData(prev => ({ ...prev, contactEmail: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Business Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Tell us about your business, experience, and what makes you unique..."
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={4}
                  />
                </div>

                {/* Photo Upload */}
                <PhotoUpload
                  onPhotoChange={(photoUrl) => setFormData(prev => ({ ...prev, profilePhotoUrl: photoUrl }))}
                  currentPhotoUrl={formData.profilePhotoUrl}
                  userId={user?.id || ''}
                  label="Profile Photo"
                  required
                />

                {/* Location Information */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Service Location *</Label>
                  <LocationInput
                    onLocationChange={(location) => setFormData(prev => ({
                      ...prev,
                      address: location.address,
                      city: location.city,
                      state: location.state,
                      coordinates: location.coordinates,
                      serviceRadius: location.serviceRadius,
                    }))}
                    initialLocation={{
                      address: formData.address,
                      city: formData.city,
                      state: formData.state,
                      serviceRadius: formData.serviceRadius,
                    }}
                  />
                </div>

                <div className="space-y-3">
                  <Label>Services You Provide *</Label>
                  {servicesLoading ? (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Loading available services...
                    </div>
                  ) : services.length === 0 ? (
                    <div className="text-sm text-muted-foreground py-4">
                      No services available. Please contact support if this issue persists.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {services.map((service) => (
                        <div key={service.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={service.id}
                            checked={formData.selectedServices.includes(service.id)}
                            onCheckedChange={(checked) => handleServiceToggle(service.id, checked as boolean)}
                          />
                          <Label htmlFor={service.id} className="text-sm">
                            {service.title}
                          </Label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <ProviderKycDocuments userId={user?.id ?? ''} />

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="terms"
                    checked={formData.agreedToTerms}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, agreedToTerms: checked as boolean }))}
                  />
                  <Label htmlFor="terms" className="text-sm">
                    I confirm my details are accurate and understand the minimum wallet and per-job commission rules above *
                  </Label>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={loading || servicesLoading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submitting Application...
                    </>
                  ) : servicesLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Loading Services...
                    </>
                  ) : (
                    'Submit Application'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

const ProviderRegistrationEntry = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-background"><Header /><p className="text-center py-12">Loading...</p></div>;
  if (user) return <ProviderRegistration />;
  return <div className="min-h-screen bg-background"><Header /><div className="container mx-auto px-4 py-10 max-w-2xl"><Card><CardHeader><CardTitle>Become a Service Provider</CardTitle><CardDescription>Join Mangal Hands and offer services in your area.</CardDescription></CardHeader><CardContent className="space-y-5">
    <ol className="space-y-3 text-sm list-decimal pl-5"><li>Sign in or create your account.</li><li>Add business details, a profile photo, service location and services.</li><li>Admin reviews your application. Track the decision in your provider dashboard.</li><li>Set working hours and fund your wallet before accepting new jobs.</li></ol>
    <div className="rounded-lg bg-muted/40 p-4 text-sm space-y-2"><p>KYC documents are optional when joining; you may submit them later.</p><p>The normal minimum wallet balance is ₹1,000, adjustable by admin. Commission is a fixed amount set by admin for each job and charged only when the job is completed.</p></div>
    <Button asChild className="w-full"><Link to="/login">Sign in or create an account</Link></Button>
  </CardContent></Card></div></div>;
};

export const Route = createFileRoute("/provider/register")({
  head: () => ({
    meta: [
      { title: "Become a service provider | Mangal Hands" },
      { name: "description", content: "Apply to offer your services through Mangal Hands." },
      { property: "og:title", content: "Become a service provider | Mangal Hands" },
      { property: "og:description", content: "Apply to offer your services through Mangal Hands." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProviderRegistrationEntry,
});
