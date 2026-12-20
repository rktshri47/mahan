import { useState, useEffect } from "react";
import { Star, MapPin, Clock, CheckCircle, Navigation } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { useGeocoding } from "@/hooks/useGeocoding";
import { useAuth } from "@/contexts/AuthContext";

interface Provider {
  id: string;
  business_name: string;
  profile_photo_url?: string | null;
  average_rating: number;
  total_reviews: number;
  experience_years: number;
  contact_phone: string;
  contact_email: string;
  latitude?: number | null;
  longitude?: number | null;
  distance?: number;
}

interface ProviderSelectorProps {
  serviceId: string;
  subServiceId: string;
  selectedProvider: string;
  onProviderSelect: (providerId: string) => void;
  userAddress?: string;
}

const ProviderSelector = ({ 
  serviceId, 
  subServiceId, 
  selectedProvider, 
  onProviderSelect,
  userAddress
}: ProviderSelectorProps) => {
  const { user } = useAuth();
  const { geocodeAddress, calculateDistance } = useGeocoding();
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [userCoordinates, setUserCoordinates] = useState<{lat: number, lng: number} | null>(null);

  // Geocode user address when it changes
  useEffect(() => {
    const geocodeUserAddress = async () => {
      if (userAddress && userAddress.trim()) {
        const result = await geocodeAddress(userAddress);
        if (result) {
          setUserCoordinates({ lat: result.latitude, lng: result.longitude });
        }
      }
    };

    geocodeUserAddress();
  }, [userAddress, geocodeAddress]);

  useEffect(() => {
    const fetchProviders = async () => {
      try {
        setLoading(true);
        
        // First, get all providers who offer this service
        const { data: providerServices, error: psError } = await supabase
          .from('provider_services')
          .select(`
            provider_id,
            service_providers!inner (
              id,
              business_name,
              profile_photo_url,
              average_rating,
              total_reviews,
              experience_years,
              contact_phone,
              contact_email,
              status,
              latitude,
              longitude
            )
          `)
          .eq('service_id', serviceId)
          .eq('is_active', true);

        if (psError) {
          console.error('Error fetching providers:', psError);
          return;
        }

        // Filter for approved providers and calculate distances
        let approvedProviders = providerServices
          ?.filter(ps => ps.service_providers.status === 'approved')
          .map(ps => {
            const provider: Provider = {
              id: ps.service_providers.id,
              business_name: ps.service_providers.business_name,
              profile_photo_url: ps.service_providers.profile_photo_url,
              average_rating: ps.service_providers.average_rating || 0,
              total_reviews: ps.service_providers.total_reviews || 0,
              experience_years: ps.service_providers.experience_years || 0,
              contact_phone: ps.service_providers.contact_phone,
              contact_email: ps.service_providers.contact_email,
              latitude: ps.service_providers.latitude,
              longitude: ps.service_providers.longitude,
            };

            // Calculate distance if both user and provider coordinates are available
            if (userCoordinates && provider.latitude && provider.longitude) {
              provider.distance = calculateDistance(
                userCoordinates.lat,
                userCoordinates.lng,
                provider.latitude,
                provider.longitude
              );
            }

            return provider;
          }) || [];

        // Sort by distance if available, then by rating
        approvedProviders.sort((a, b) => {
          if (a.distance !== undefined && b.distance !== undefined) {
            return a.distance - b.distance;
          }
          if (a.distance !== undefined) return -1;
          if (b.distance !== undefined) return 1;
          return b.average_rating - a.average_rating;
        });

        setProviders(approvedProviders);
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };

    if (serviceId) {
      fetchProviders();
    }
  }, [serviceId, subServiceId, userCoordinates, calculateDistance]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex items-start gap-6">
                <div className="w-20 h-20 bg-muted rounded-full shrink-0"></div>
                <div className="flex-1 space-y-3">
                  <div className="h-6 bg-muted rounded-sm w-3/4"></div>
                  <div className="h-4 bg-muted rounded-sm w-1/2"></div>
                  <div className="flex gap-2">
                    <div className="h-6 bg-muted rounded-sm w-20"></div>
                    <div className="h-6 bg-muted rounded-sm w-24"></div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (providers.length === 0) {
    return (
      <Card className="text-center p-8">
        <CardContent>
          <p className="text-muted-foreground mb-4">
            No service providers are currently available for this service in your area.
          </p>
          <p className="text-sm text-muted-foreground">
            Please try again later or contact us directly.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-center mb-6">
        <p className="text-lg font-body text-muted-foreground">
          Choose from {providers.length} available service provider{providers.length > 1 ? 's' : ''} in your area
        </p>
      </div>

      <div className="grid gap-4">
        {providers.map((provider) => (
          <Card 
            key={provider.id}
            className={cn(
              "group cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-1",
              selectedProvider === provider.id 
                ? "ring-2 ring-primary shadow-lg bg-linear-to-br from-primary/5 to-accent/5" 
                : "hover:border-primary/50"
            )}
            onClick={() => onProviderSelect(provider.id)}
          >
            <CardContent className="p-6">
              <div className="flex items-start gap-6">
                {/* Provider Photo */}
                <Avatar className="w-20 h-20 border-2 border-primary/10 group-hover:border-primary/30 transition-all shrink-0">
                  <AvatarImage 
                    src={provider.profile_photo_url ?? undefined} 
                    alt={provider.business_name}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-linear-to-br from-primary to-accent text-primary-foreground text-xl font-bold">
                    {getInitials(provider.business_name)}
                  </AvatarFallback>
                </Avatar>

                {/* Provider Info */}
                <div className="flex-1 min-w-0">
                  {/* Name & Rating */}
                  <div className="mb-3">
                    <h3 className="text-xl font-bold text-foreground mb-1 truncate">
                      {provider.business_name}
                    </h3>
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-semibold text-foreground">
                          {provider.average_rating.toFixed(1)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          ({provider.total_reviews} reviews)
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="w-4 h-4" />
                        <span>{provider.experience_years} years exp.</span>
                      </div>
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <Badge variant="default" className="text-xs">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Verified
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      Professional
                    </Badge>
                    {provider.distance !== undefined && provider.distance <= 5 && (
                      <Badge variant="outline" className="text-xs border-accent text-accent">
                        <Navigation className="w-3 h-3 mr-1" />
                        Nearby
                      </Badge>
                    )}
                  </div>

                  {/* Distance */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                    <MapPin className="w-4 h-4" />
                    <span>
                      {provider.distance !== undefined 
                        ? `${provider.distance.toFixed(1)} km away` 
                        : "Service available in your area"
                      }
                    </span>
                  </div>

                  {/* Select Button - Mobile Full Width, Desktop Inline */}
                  <Button 
                    variant={selectedProvider === provider.id ? "default" : "outline"}
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={(e) => {
                      e.stopPropagation();
                      onProviderSelect(provider.id);
                    }}
                  >
                    {selectedProvider === provider.id ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Selected
                      </>
                    ) : (
                      "Select Provider"
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ProviderSelector;