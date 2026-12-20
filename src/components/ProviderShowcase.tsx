import { useState, useEffect, useMemo, useRef } from "react";
import { Star, MapPin, Award, Clock, CheckCircle, Shield, Zap, Users, Info, Phone, Mail } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { useGeocoding } from "@/hooks/useGeocoding";
import { useLocation } from "@/contexts/LocationContext";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";

interface Provider {
  id: string;
  business_name: string;
  profile_photo_url?: string | null;
  experience_years?: number | null;
  average_rating?: number | null;
  total_reviews?: number | null;
  services_completed?: number | null;
  response_time_avg?: number | null;
  specializations?: any;
  badges?: any;
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  description?: string | null;
  distance?: number;
}

interface ProviderShowcaseProps {
  serviceId: string;
  userAddress: string;
  userCoordinates?: { lat: number; lng: number };
  onBack: () => void;
  onProviderSelect: (providerId: string) => void;
}

const ProviderShowcase = ({ serviceId, userAddress, userCoordinates: passedCoordinates, onBack, onProviderSelect }: ProviderShowcaseProps) => {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const { locationData } = useLocation();
  const { geocodeAddress, calculateDistance } = useGeocoding();
  const fetchInProgressRef = useRef(false);

  // Memoize user coordinates to prevent unnecessary re-renders
  const userCoordinates = useMemo(() => {
    if (locationData) {
      return { lat: locationData.latitude, lng: locationData.longitude };
    }
    return passedCoordinates || null;
  }, [
    locationData?.latitude,
    locationData?.longitude,
    passedCoordinates?.lat,
    passedCoordinates?.lng,
  ]);

  useEffect(() => {
    // Only geocode if no coordinates available from global context or passed props
    if (!userCoordinates && userAddress) {
      geocodeUserAddress();
    }
  }, [userAddress, locationData]);

  useEffect(() => {
    if (serviceId) {
      fetchProviders();
    }
  }, [serviceId, userCoordinates?.lat, userCoordinates?.lng]);

  const geocodeUserAddress = async () => {
    const result = await geocodeAddress(userAddress);
    if (result) {
      // This is only used as fallback - we don't set state since we use getUserCoordinates()
      console.log('Geocoded fallback address:', result);
    }
  };

  const fetchProviders = async () => {
    // Prevent overlapping fetches
    if (fetchInProgressRef.current) {
      console.log('Fetch already in progress, skipping...');
      return;
    }

    try {
      fetchInProgressRef.current = true;
      setLoading(true);
      
      // Step 1: Fetch top-rated providers (4.0+ rating, 5+ reviews)
      const { data: topProviders, error: topError } = await supabase
        .from('service_providers')
        .select(`
          id,
          business_name,
          profile_photo_url,
          experience_years,
          average_rating,
          total_reviews,
          services_completed,
          response_time_avg,
          specializations,
          badges,
          latitude,
          longitude,
          city,
          description,
          provider_services!inner(service_id)
        `)
        .eq('status', 'approved')
        .eq('provider_services.service_id', serviceId)
        .eq('provider_services.is_active', true)
        .gte('average_rating', 4.0)
        .gte('total_reviews', 5);

      if (topError) throw topError;

      let processedProviders = topProviders || [];

      // Step 2: Apply distance filtering (25km max) and smart sorting
      if (userCoordinates) {
        processedProviders = processedProviders
          .map(provider => ({
            ...provider,
            distance: provider.latitude && provider.longitude 
              ? calculateDistance(
                  userCoordinates.lat, 
                  userCoordinates.lng, 
                  provider.latitude, 
                  provider.longitude
                )
              : null
          }))
          .filter(provider => {
            // Allow providers without location OR within 25km
            if (provider.distance === null) return true;
            return provider.distance <= 25;
          })
          .sort((a, b) => {
            // Prioritize providers WITH distance over those without
            if (a.distance !== null && b.distance === null) return -1;
            if (a.distance === null && b.distance !== null) return 1;
            
            // Both have distance - apply smart sorting
            if (a.distance !== null && b.distance !== null) {
              if (a.distance <= 5 && b.distance <= 5) {
                // Both within 5km - prioritize rating
                return (b.average_rating || 0) - (a.average_rating || 0);
              }
              // Beyond 5km - prioritize distance
              return a.distance - b.distance;
            }
            
            // Both have NO distance - sort by rating only
            return (b.average_rating || 0) - (a.average_rating || 0);
          });
      } else {
        // No coordinates - sort by rating only
        processedProviders.sort((a, b) => (b.average_rating || 0) - (a.average_rating || 0));
      }

      // Step 3: FALLBACK - If no top-rated providers, fetch lower-rated ones
      if (processedProviders.length === 0) {
        const { data: fallbackProviders, error: fallbackError } = await supabase
          .from('service_providers')
          .select(`
            id,
            business_name,
            profile_photo_url,
            experience_years,
            average_rating,
            total_reviews,
            services_completed,
            response_time_avg,
            specializations,
            badges,
            latitude,
            longitude,
            city,
            description,
            provider_services!inner(service_id)
          `)
          .eq('status', 'approved')
          .eq('provider_services.service_id', serviceId)
          .eq('provider_services.is_active', true)
          .gte('average_rating', 3.0)
          .order('average_rating', { ascending: false });

        if (fallbackError) throw fallbackError;

        let fallbackProcessed = fallbackProviders || [];

        // Apply same distance filtering and sorting
        if (userCoordinates) {
          fallbackProcessed = fallbackProcessed
            .map(provider => ({
              ...provider,
              distance: provider.latitude && provider.longitude 
                ? calculateDistance(
                    userCoordinates.lat, 
                    userCoordinates.lng, 
                    provider.latitude, 
                    provider.longitude
                  )
                : null
            }))
            .filter(provider => {
              // Allow providers without location OR within 25km
              if (provider.distance === null) return true;
              return provider.distance <= 25;
            })
            .sort((a, b) => {
              // Prioritize providers WITH distance
              if (a.distance !== null && b.distance === null) return -1;
              if (a.distance === null && b.distance !== null) return 1;
              
              // Both have distance - prioritize closest
              if (a.distance !== null && b.distance !== null) {
                return a.distance - b.distance;
              }
              
              // Both have NO distance - sort by rating
              return (b.average_rating || 0) - (a.average_rating || 0);
            });
        }

        processedProviders = fallbackProcessed;
      }

      // Show top 5 providers
      setProviders(processedProviders.slice(0, 5));
    } catch (error) {
      console.error('Error fetching providers:', error);
      toast({ title: "Failed to load providers", variant: "destructive" });
    } finally {
      setLoading(false);
      fetchInProgressRef.current = false;
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getBadgeIcon = (badge: string) => {
    switch (badge.toLowerCase()) {
      case 'verified':
        return <Shield className="w-3 h-3" />;
      case 'top_rated':
        return <Award className="w-3 h-3" />;
      case 'quick_response':
        return <Zap className="w-3 h-3" />;
      default:
        return <CheckCircle className="w-3 h-3" />;
    }
  };

  const getBadgeVariant = (badge: string) => {
    switch (badge.toLowerCase()) {
      case 'verified':
        return 'default';
      case 'top_rated':
        return 'secondary';
      case 'quick_response':
        return 'outline';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <div>
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
            Available <span className="text-primary">Professionals</span>
          </h1>
          <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto">
            Finding qualified providers in your area...
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="shadow-card">
              <CardContent className="p-6">
                <div className="flex items-start gap-6">
                  <Skeleton className="w-20 h-20 rounded-full shrink-0" />
                  <div className="flex-1 space-y-3">
                    <Skeleton className="h-7 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <div className="flex gap-2 flex-wrap">
                      <Skeleton className="h-6 w-20" />
                      <Skeleton className="h-6 w-24" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-12 w-full mt-4" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="text-center mb-8">
        <h1 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
          Select Your <span className="text-primary">Service Provider</span>
        </h1>
        <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto mb-4">
          Choose from qualified professionals in your area
        </p>
        
        {/* Location Status Indicator */}
        <div className="flex flex-col items-center gap-2 mb-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full">
            <CheckCircle className="w-4 h-4 text-primary" />
            <span className="text-sm font-body text-primary">All providers are verified and background-checked</span>
          </div>
          
          {userCoordinates ? (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-accent/10 rounded-full">
              <MapPin className="w-3 h-3 text-accent" />
              <span className="text-xs font-body text-accent">
                Sorted by distance from your location
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-muted rounded-full">
              <Star className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs font-body text-muted-foreground">
                Sorted by rating (location not available)
              </span>
            </div>
          )}
        </div>
      </div>

      {providers.length === 0 ? (
        <Card className="p-8 text-center max-w-2xl mx-auto">
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="text-2xl font-heading font-bold text-foreground mb-3">
                No Providers Available in Your Area
              </h3>
              <p className="text-base font-body text-muted-foreground mb-6 max-w-md mx-auto">
                We couldn't find any service providers within 25km of your location.
              </p>
              
              {/* Admin Assignment Notice */}
              <Alert className="bg-accent-light border-accent mb-6">
                <Info className="h-5 w-5 text-accent" />
                <AlertDescription className="font-body text-left">
                  <strong className="text-foreground block mb-2">Don't worry!</strong>
                  <p className="text-sm text-muted-foreground mb-2">
                    Our admin team will manually assign the best available provider for your service. 
                    You can proceed with your booking, and we'll ensure a qualified professional is assigned to you.
                  </p>
                  <div className="mt-3 pt-3 border-t border-border">
                    <p className="text-xs font-semibold text-foreground mb-2">⏱️ Typical Assignment Timeline:</p>
                    <p className="text-xs text-muted-foreground">
                      • During business hours (9 AM - 6 PM): <strong className="text-accent">1-2 hours</strong><br/>
                      • After hours: <strong className="text-accent">2-4 hours</strong><br/>
                      • Maximum guaranteed time: <strong className="text-accent">24 hours</strong>
                    </p>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Urgent Help Section */}
              <div className="bg-background border-2 border-destructive/30 rounded-lg p-4 mb-6">
                <h4 className="font-heading font-semibold text-destructive mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Need Urgent Help?
                </h4>
                <p className="text-sm font-body text-muted-foreground mb-3">
                  Contact our support team directly:
                </p>
                <div className="flex flex-col gap-2 text-sm">
                  <a href="tel:+919876543210" className="flex items-center gap-2 text-primary hover:underline">
                    <Phone className="w-4 h-4" />
                    <span>Call: +91 98765 43210</span>
                  </a>
                  <a href="https://wa.me/919876543210" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary hover:underline">
                    <Users className="w-4 h-4" />
                    <span>WhatsApp: +91 98765 43210</span>
                  </a>
                  <a href="mailto:support@mangalman.in" className="flex items-center gap-2 text-primary hover:underline">
                    <Mail className="w-4 h-4" />
                    <span>Email: support@mangalman.in</span>
                  </a>
                </div>
              </div>

              {/* What Happens Next */}
              <div className="bg-background border border-border rounded-lg p-4 mb-6 text-left">
                <h4 className="font-heading font-semibold text-foreground mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-primary" />
                  What Happens Next:
                </h4>
                <ul className="space-y-2 text-sm font-body text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold mt-0.5">1.</span>
                    <span>Complete your booking with all booking details</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold mt-0.5">2.</span>
                    <span>Our admin will review and assign the best available provider</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold mt-0.5">3.</span>
                    <span>You'll receive confirmation with provider details via email & SMS</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary font-bold mt-0.5">4.</span>
                    <span>Provider will contact you to confirm timing and service details</span>
                  </li>
                </ul>
              </div>

              {/* Why Admin Assignment Works */}
              <div className="bg-accent-light/50 border border-accent/30 rounded-lg p-4 mb-6 text-left">
                <h4 className="font-heading font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-accent" />
                  Why Admin Assignment Works:
                </h4>
                <ul className="space-y-2 text-sm font-body text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                    <span>Access to providers beyond standard 25km search radius</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                    <span>Manual verification of real-time availability</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                    <span>Personalized matching based on service complexity</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                    <span>Priority assignment for urgent requests</span>
                  </li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button 
                  onClick={() => onProviderSelect('admin-assigned')}
                  size="lg" 
                  className="bg-primary hover:bg-primary-dark"
                >
                  Continue Booking (Admin Will Assign) →
                </Button>
                <Button onClick={onBack} variant="outline" size="lg">
                  ← Change Service or Location
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <>
          {/* Phase 1: Let Admin Choose Option (When Providers ARE Available) */}
          <Card className="mb-8 max-w-4xl mx-auto border-2 border-accent/50 bg-linear-to-br from-accent-light/30 to-background shadow-lg">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-accent-gradient rounded-full flex items-center justify-center shrink-0">
                  <Shield className="w-6 h-6 text-accent-foreground" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-heading font-bold text-foreground mb-2 flex items-center gap-2">
                    Not Sure Which Provider to Choose?
                    <Badge variant="outline" className="bg-accent text-accent-foreground border-accent text-xs">
                      Recommended
                    </Badge>
                  </h3>
                  <p className="text-sm font-body text-muted-foreground mb-4">
                    Let our admin team select the best provider for you based on:
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                    <div className="flex items-start gap-2">
                      <Clock className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                      <span className="text-sm font-body text-muted-foreground">Best availability matching your schedule</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                      <span className="text-sm font-body text-muted-foreground">Closest proximity to your location</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Star className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                      <span className="text-sm font-body text-muted-foreground">Highest ratings and customer reviews</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Award className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                      <span className="text-sm font-body text-muted-foreground">Specialized expertise for your service</span>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={() => onProviderSelect('admin-assigned')}
                    size="lg"
                    className="w-full sm:w-auto bg-accent hover:bg-accent-dark text-accent-foreground"
                  >
                    <Shield className="w-4 h-4 mr-2" />
                    Let Admin Choose Best Provider for Me
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Separator */}
          <div className="flex items-center gap-4 max-w-4xl mx-auto mb-8">
            <div className="flex-1 h-px bg-border"></div>
            <span className="text-sm font-body text-muted-foreground">Or select a provider yourself</span>
            <div className="flex-1 h-px bg-border"></div>
          </div>

          {/* Provider Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {providers.map((provider) => (
            <Card 
              key={provider.id} 
              className="group shadow-card hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 overflow-hidden"
            >
              <CardContent className="p-6">
                {/* Top Section: Avatar + Name + Primary Badges */}
                <div className="flex items-start gap-4 mb-4">
                  <Avatar className="w-20 h-20 border-2 border-primary/10 group-hover:border-primary/30 transition-all shrink-0">
                    <AvatarImage 
                      src={provider.profile_photo_url || ''} 
                      alt={provider.business_name}
                      className="object-cover"
                    />
                    <AvatarFallback className="bg-linear-to-br from-primary to-accent text-primary-foreground text-xl font-bold">
                      {getInitials(provider.business_name)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-bold text-foreground mb-2 truncate">
                      {provider.business_name}
                    </h3>
                    
                    {/* Primary Badges: Distance & Rating */}
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {/* Distance Badge - Large & Prominent */}
                      {provider.distance && (
                        <Badge 
                          variant={provider.distance <= 5 ? "default" : "secondary"} 
                          className="text-xs"
                        >
                          <MapPin className="w-3 h-3 mr-1" />
                          {provider.distance.toFixed(1)}km
                        </Badge>
                      )}
                      
                      {/* Rating Badge - Gold/Yellow */}
                      {provider.average_rating && (
                        <Badge 
                          className="text-xs bg-yellow-500 hover:bg-yellow-600 text-white border-yellow-600"
                        >
                          <Star className="w-3 h-3 mr-1 fill-current" />
                          {provider.average_rating.toFixed(1)} ({provider.total_reviews})
                        </Badge>
                      )}
                      
                      {/* Top Rated Badge */}
                      {provider.average_rating && provider.average_rating >= 4.8 && (
                        <Badge className="text-xs bg-amber-500 hover:bg-amber-600 text-white">
                          <Award className="w-3 h-3 mr-1" />
                          Top
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {/* Middle Section: Key Stats */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                    {provider.experience_years && (
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{provider.experience_years} years</span>
                      </div>
                    )}
                    
                    {provider.services_completed && (
                      <div className="flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{provider.services_completed} jobs</span>
                      </div>
                    )}

                    {provider.response_time_avg && (
                      <div className="flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5" />
                        <span>
                          {provider.response_time_avg < 60 
                            ? `${provider.response_time_avg}m` 
                            : `${Math.round(provider.response_time_avg / 60)}h`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Secondary Badges */}
                  {provider.badges && Array.isArray(provider.badges) && provider.badges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {provider.badges.slice(0, 3).map((badge, index) => (
                        <Badge 
                          key={index} 
                          variant={getBadgeVariant(badge)} 
                          className="text-xs"
                        >
                          {getBadgeIcon(badge)}
                          <span className="ml-1">{badge.replace('_', ' ')}</span>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Section: Specializations & Description */}
                {(provider.specializations?.length > 0 || provider.description) && (
                  <div className="space-y-2 mb-4 pb-4 border-b border-border">
                    {provider.specializations && Array.isArray(provider.specializations) && provider.specializations.length > 0 && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1.5 font-medium">Specializes in:</p>
                        <div className="flex flex-wrap gap-1">
                          {provider.specializations.slice(0, 3).map((spec, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {spec}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {provider.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {provider.description}
                      </p>
                    )}
                  </div>
                )}

                {/* Footer: Select Button - Full Width */}
                <Button 
                  onClick={() => onProviderSelect(provider.id)}
                  className="w-full"
                  size="lg"
                >
                  Select Provider
                </Button>
              </CardContent>
            </Card>
            ))}
          </div>
        </>
      )}

      <div className="text-center mt-8">
        <div className="flex justify-between mb-6">
          <Button variant="outline" onClick={onBack} size="lg">
            ← Back
          </Button>
        </div>
        <Card className="max-w-2xl mx-auto bg-primary/5 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-center gap-2 mb-3">
              <CheckCircle className="w-5 h-5 text-primary" />
              <h3 className="font-heading font-semibold text-foreground">
                Quality Assurance Guaranteed
              </h3>
            </div>
            <p className="text-muted-foreground font-body text-sm mb-4">
              All providers are thoroughly verified and background-checked to ensure you receive professional and reliable service.
            </p>
            <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Shield className="w-3 h-3 text-primary" />
                <span>Verified & Insured</span>
              </div>
              <div className="flex items-center gap-1">
                <Award className="w-3 h-3 text-primary" />
                <span>Quality Guaranteed</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-primary" />
                <span>24/7 Support</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProviderShowcase;