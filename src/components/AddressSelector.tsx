import { useState, useEffect, useRef, useCallback } from "react";
import { MapPin, Home, Star, Loader2, Map } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "@/contexts/LocationContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { cn } from "@/lib/utils";
import { useGeocoding } from "@/hooks/useGeocoding";
import { MapLocationPicker } from "./MapLocationPicker";

interface Address {
  id: string;
  address_text: string;
  label: string | null;
  is_default: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

interface AddressSelectorProps {
  selectedAddress?: string;
  onAddressSelect: (addressData: {
    text: string;
    coordinates?: { lat: number; lng: number } | undefined;
  }) => void;
}

const AddressSelector = ({ selectedAddress, onAddressSelect }: AddressSelectorProps) => {
  const { user } = useAuth();
  const { locationData, loading: locationLoading, requestLocation } = useLocation();
  const { geocodeAddress, getAutocompleteSuggestions, loading: geocoding } = useGeocoding();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [newAddress, setNewAddress] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchAddresses();
    }
  }, [user]);

  const fetchAddresses = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_addresses')
        .select('id, address_text, label, is_default, latitude, longitude')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching addresses:', error);
        return;
      }

      setAddresses(data || []);
    } catch (error) {
      console.error('Error fetching addresses:', error);
    }
  };

  const handleAddressInputChange = useCallback(async (value: string) => {
    setNewAddress(value);
    
    if (suggestionTimeoutRef.current) {
      clearTimeout(suggestionTimeoutRef.current);
    }
    
    suggestionTimeoutRef.current = setTimeout(async () => {
      if (value.length >= 3) {
        const addressSuggestions = await getAutocompleteSuggestions(value);
        setSuggestions(addressSuggestions);
        setShowSuggestions(true);
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300);
  }, [getAutocompleteSuggestions]);

  const handleSelectSuggestion = (suggestion: any) => {
    setNewAddress(suggestion.description);
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Handle using current location from global context
  const handleUseCurrentLocation = () => {
    if (locationData) {
      onAddressSelect({
        text: locationData.address,
        coordinates: { lat: locationData.latitude, lng: locationData.longitude }
      });
      sonnerToast.success("Using your current location");
    } else {
      requestLocation();
      sonnerToast.info("Getting your location...");
    }
  };

  const handleSaveAddress = async () => {
    if (!user || !newAddress.trim()) return;

    setLoading(true);
    try {
      // Geocode the address to get coordinates and structured data
      const geocodeResult = await geocodeAddress(newAddress.trim());
      
      let addressData: any = {
        user_id: user.id,
        address_text: newAddress.trim(),
        label: newLabel.trim() || null,
        is_default: addresses.length === 0 // First address becomes default
      };

      // Add geocoded data if available
      if (geocodeResult) {
        addressData = {
          ...addressData,
          latitude: geocodeResult.latitude,
          longitude: geocodeResult.longitude,
          city: geocodeResult.city,
          state: geocodeResult.state,
          postal_code: geocodeResult.postal_code
        };
      }

      const { error } = await supabase
        .from('user_addresses')
        .insert([addressData]);

      if (error) {
        toast({
          title: "Error",
          description: "Failed to save address. Please try again.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Address Saved",
        description: geocodeResult ? "Address saved with location data." : "Address saved successfully.",
      });

      setNewAddress("");
      setNewLabel("");
      setSuggestions([]);
      setShowSuggestions(false);
      onAddressSelect({ 
        text: newAddress,
        coordinates: geocodeResult ? { lat: geocodeResult.latitude, lng: geocodeResult.longitude } : undefined
      });
      fetchAddresses();
    } catch (error) {
      console.error('Error saving address:', error);
      toast({
        title: "Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAddress = (address: Address) => {
    // Pass saved coordinates if available
    const coordinates = address.latitude && address.longitude 
      ? { lat: address.latitude, lng: address.longitude }
      : undefined;
      
    onAddressSelect({ 
      text: address.address_text,
      coordinates 
    });
  };

  if (!user) {
    return (
      <div className="space-y-4">
        <Input
          placeholder="Enter your complete address where service is required"
          className="font-body"
          value={selectedAddress || ""}
          onChange={(e) => onAddressSelect({ text: e.target.value })}
        />
        <p className="font-body text-sm text-muted-foreground">
          Please provide the complete address including landmark for easy location.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Saved Addresses - Show First if Available */}
      {addresses.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-heading font-medium text-foreground">
            Your Saved Addresses
          </h4>
          <div className="grid grid-cols-1 gap-3">
            {addresses.map((address) => (
              <Card 
                key={address.id}
                className={cn(
                  "cursor-pointer transition-all duration-200 hover:shadow-card",
                  selectedAddress === address.address_text && "ring-2 ring-primary"
                )}
                onClick={() => handleSelectAddress(address)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 w-8 h-8 bg-primary-light rounded-full flex items-center justify-center">
                      {address.is_default ? (
                        <Star className="w-4 h-4 text-primary fill-primary" />
                      ) : (
                        <Home className="w-4 h-4 text-primary" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-body font-medium text-foreground">
                          {address.label || "Address"}
                        </span>
                        {address.is_default && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-body">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="font-body text-sm text-muted-foreground line-clamp-2">
                        {address.address_text}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Always-visible Address Input Section */}
      <div className="space-y-3">
        {addresses.length > 0 && (
          <Label className="font-body text-sm text-muted-foreground">
            Or use a different address
          </Label>
        )}
        
        {/* Direct Address Input with Autocomplete */}
        <div className="relative">
          <Input
            id="new-address"
            placeholder="Start typing your address..."
            className="font-body"
            value={newAddress}
            onChange={(e) => handleAddressInputChange(e.target.value)}
            onFocus={() => newAddress.length >= 3 && setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          />
          {geocoding && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          )}
          
          {/* Address Suggestions */}
          {showSuggestions && suggestions.length > 0 && (
            <Card className="absolute top-full left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto shadow-lg">
              <CardContent className="p-0">
                {suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                    onClick={() => handleSelectSuggestion(suggestion)}
                  >
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                      <div>
                        <p className="font-body text-sm font-medium">
                          {suggestion.structured_formatting?.main_text || suggestion.description}
                        </p>
                        {suggestion.structured_formatting?.secondary_text && (
                          <p className="font-body text-xs text-muted-foreground">
                            {suggestion.structured_formatting.secondary_text}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Map Picker Button */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground font-body">
              or
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full font-body"
          onClick={() => setIsMapPickerOpen(true)}
        >
          <Map className="w-4 h-4 mr-2" />
          Choose location on map
        </Button>

        {/* Optional: Address Label - Only shows when address is typed */}
        {newAddress.trim() && (
          <div className="pt-2">
            <Label htmlFor="address-label" className="font-body text-sm">
              Save as (Optional)
            </Label>
            <Input
              id="address-label"
              placeholder="e.g., Home, Office, Mom's place"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="font-body mt-1"
            />
          </div>
        )}

        {/* Action Button - Only shows when address is typed */}
        {newAddress.trim() && (
          <Button
            type="button"
            onClick={handleSaveAddress}
            disabled={loading}
            className="w-full font-body"
          >
            {loading ? "Saving..." : "Save & Use Address"}
          </Button>
        )}
      </div>

      {/* Map Location Picker */}
      <MapLocationPicker
        isOpen={isMapPickerOpen}
        onClose={() => setIsMapPickerOpen(false)}
        onLocationSelect={(location) => {
          setNewAddress(location.address);
          onAddressSelect({
            text: location.address,
            coordinates: location.coordinates,
          });
          sonnerToast.success("Location selected from map");
        }}
        initialLocation={locationData ? { lat: locationData.latitude, lng: locationData.longitude } : undefined}
      />
    </div>
  );
};

export default AddressSelector;