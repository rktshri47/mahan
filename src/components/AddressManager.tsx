import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MapPin, Home, Briefcase, Star, Trash2, Map, Loader2 } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useLocation } from "@/contexts/LocationContext";
import { useGeocoding } from "@/hooks/useGeocoding";
import { MapLocationPicker } from "./MapLocationPicker";
import { cn } from "@/lib/utils";
import type { AddressDetails } from "@/lib/service-cities";

interface SavedAddress {
  id: string;
  address_text: string;
  label: string | null;
  is_default: boolean;
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
}

interface AddressManagerProps {
  userId: string;
  /** details carry the city, state and PIN code when the address has them. */
  onSelectAddress: (address: string, details?: AddressDetails | undefined) => void;
  selectedAddress?: string;
}

export function AddressManager({ userId, onSelectAddress, selectedAddress }: AddressManagerProps) {
  const { locationData } = useLocation();
  const { geocodeAddress, getAutocompleteSuggestions, loading: geocoding } = useGeocoding();
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newAddress, setNewAddress] = useState("");
  const [newLabel, setNewLabel] = useState<"home" | "work" | "other">("home");
  const [isSaving, setIsSaving] = useState(false);
  const [isMapPickerOpen, setIsMapPickerOpen] = useState(false);
  const [addressCoordinates, setAddressCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestionTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [selectedId, setSelectedId] = useState<string>("");
  const [tempMapAddress, setTempMapAddress] = useState<{ address: string; coordinates: { lat: number; lng: number }; details?: AddressDetails | undefined } | null>(null);

  useEffect(() => {
    fetchSavedAddresses();
  }, [userId]);

  // Sync selectedId with selectedAddress prop
  useEffect(() => {
    if (selectedAddress) {
      // Check if it matches tempMapAddress
      if (tempMapAddress && tempMapAddress.address === selectedAddress) {
        setSelectedId("temp-map-address");
        return;
      }
      
      // Check saved addresses
      const matchingAddress = savedAddresses.find(addr => addr.address_text === selectedAddress);
      if (matchingAddress) {
        setSelectedId(matchingAddress.id);
      } else {
        setSelectedId("");
      }
    } else {
      setSelectedId("");
    }
  }, [selectedAddress, savedAddresses, tempMapAddress]);

  const fetchSavedAddresses = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("user_addresses")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setSavedAddresses(data || []);
    } catch (error: any) {
      console.error("Error fetching addresses:", error);
      toast.error("Failed to load saved addresses");
    } finally {
      setIsLoading(false);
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
    setAddressCoordinates(null); // Will be geocoded on save
  };

  const handleSaveAddress = async () => {
    if (!newAddress.trim()) {
      toast.error("Please enter an address");
      return;
    }

    setIsSaving(true);

    try {
      // Try to geocode if we don't have coordinates
      let coords = addressCoordinates;
      let details: AddressDetails | undefined =
        tempMapAddress && tempMapAddress.address === newAddress ? tempMapAddress.details : undefined;
      if (!coords) {
        const result = await geocodeAddress(newAddress);
        if (result) {
          coords = { lat: result.latitude, lng: result.longitude };
          details = { city: result.city ?? null, state: result.state ?? null, postal_code: result.postal_code ?? null };
        }
      }

      const { error } = await supabase.from("user_addresses").insert({
        user_id: userId,
        address_text: newAddress,
        label: newLabel,
        is_default: savedAddresses.length === 0,
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        city: details?.city ?? null,
        state: details?.state ?? null,
        postal_code: details?.postal_code ?? null,
      });

      if (error) throw error;

      toast.success("Address saved & selected!");
      onSelectAddress(newAddress, details);
      setNewAddress("");
      setNewLabel("home");
      setAddressCoordinates(null);
      setSuggestions([]);
      setShowSuggestions(false);
      setTempMapAddress(null); // Clear temp map address
      fetchSavedAddresses();
    } catch (error: any) {
      console.error("Error saving address:", error);
      toast.error("Failed to save address");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAddress = async (addressId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      const { error } = await supabase
        .from("user_addresses")
        .delete()
        .eq("id", addressId);

      if (error) throw error;

      // Clear selection if the deleted address was selected (using ID)
      if (selectedId === addressId) {
        setSelectedId("");
        onSelectAddress("");
      }

      toast.success("Address deleted");
      fetchSavedAddresses();
    } catch (error: any) {
      console.error("Error deleting address:", error);
      toast.error("Failed to delete address");
    }
  };

  const handleSetDefault = async (addressId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      // Remove default from all addresses
      await supabase
        .from("user_addresses")
        .update({ is_default: false })
        .eq("user_id", userId);

      // Set new default
      const { error } = await supabase
        .from("user_addresses")
        .update({ is_default: true })
        .eq("id", addressId);

      if (error) throw error;

      toast.success("Default address updated");
      fetchSavedAddresses();
    } catch (error: any) {
      console.error("Error setting default:", error);
      toast.error("Failed to update default address");
    }
  };

  const getLabelIcon = (label: string | null) => {
    switch (label) {
      case "home":
        return <Home className="h-4 w-4" />;
      case "work":
        return <Briefcase className="h-4 w-4" />;
      default:
        return <MapPin className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Saved Addresses Section */}
      {savedAddresses.length > 0 && (
        <div className="space-y-3">
          <Label className="font-heading text-sm font-medium text-foreground">
            Your Saved Addresses
          </Label>
          <RadioGroup 
            value={selectedId} 
            onValueChange={(id) => {
              setSelectedId(id);
              
              if (id === "temp-map-address" && tempMapAddress) {
                onSelectAddress(tempMapAddress.address, tempMapAddress.details);
              } else {
                const address = savedAddresses.find(a => a.id === id);
                if (address) {
                  onSelectAddress(address.address_text, {
                    city: address.city ?? null,
                    state: address.state ?? null,
                    postal_code: address.postal_code ?? null,
                  });
                }
              }
            }}
          >
          <div className="grid grid-cols-1 gap-3">
              {/* Temporary Map Address Card */}
              {tempMapAddress && !savedAddresses.find(a => a.address_text === tempMapAddress.address) && (
                <Card
                  className={cn(
                    "cursor-pointer transition-all duration-200 hover:shadow-card border-dashed",
                    selectedId === "temp-map-address" && "ring-2 ring-primary"
                  )}
                  onClick={() => {
                    setSelectedId("temp-map-address");
                    onSelectAddress(tempMapAddress.address, tempMapAddress.details);
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <RadioGroupItem
                        value="temp-map-address"
                        id="radio-temp-map-address"
                        className="mt-1"
                      />
                      <Label 
                        htmlFor="radio-temp-map-address"
                        className="flex-1 cursor-pointer flex items-start gap-3"
                      >
                        <div className="shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                          <Map className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-body font-medium text-foreground">
                              Selected from map
                            </span>
                            <Badge variant="secondary" className="text-xs">
                              🗺️ Not saved
                            </Badge>
                          </div>
                          <p className="font-body text-sm text-muted-foreground line-clamp-2">
                            {tempMapAddress.address}
                          </p>
                        </div>
                      </Label>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setNewAddress(tempMapAddress.address);
                          setAddressCoordinates(tempMapAddress.coordinates);
                          // Scroll to save section
                          setTimeout(() => {
                            document.querySelector('[data-save-section]')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                          }, 100);
                        }}
                        className="h-8 text-xs"
                      >
                        Save
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {savedAddresses.map((address) => (
                <Card
                  key={address.id}
                  className={cn(
                    "cursor-pointer transition-all duration-200 hover:shadow-card",
                    selectedId === address.id && "ring-2 ring-primary"
                  )}
                  onClick={() => {
                    setSelectedId(address.id);
                    onSelectAddress(address.address_text, {
                    city: address.city ?? null,
                    state: address.state ?? null,
                    postal_code: address.postal_code ?? null,
                  });
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <RadioGroupItem
                        value={address.id}
                        id={`radio-${address.id}`}
                        className="mt-1"
                      />
                      <Label 
                        htmlFor={`radio-${address.id}`}
                        className="flex-1 cursor-pointer flex items-start gap-3"
                      >
                        <div className="shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                          {getLabelIcon(address.label)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-body font-medium text-foreground capitalize">
                              {address.label || "Other"}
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
                      </Label>
                      <div className="flex gap-1 shrink-0">
                        {!address.is_default && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => handleSetDefault(address.id, e)}
                            className="h-8 w-8 p-0"
                          >
                            <Star className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => handleDeleteAddress(address.id, e)}
                          className="h-8 w-8 p-0"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </RadioGroup>
        </div>
      )}

      {/* Always-visible New Address Section */}
      <div className="space-y-3">
        <Label className="font-body text-sm text-muted-foreground">
          {savedAddresses.length > 0 ? "Or add a new address" : "Add Your Address"}
        </Label>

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
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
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

        {/* Progressive Disclosure: Label Selection - Only shows when address is typed */}
        {newAddress.trim() && (
          <div className="pt-2 space-y-3 animate-in fade-in duration-200" data-save-section>
            <Label className="font-body text-sm">Save as</Label>
            <RadioGroup value={newLabel} onValueChange={(v) => setNewLabel(v as any)}>
              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-muted transition-colors">
                  <RadioGroupItem value="home" id="home" />
                  <Label htmlFor="home" className="flex items-center gap-2 cursor-pointer font-body">
                    <Home className="h-4 w-4 text-primary" />
                    Home
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-muted transition-colors">
                  <RadioGroupItem value="work" id="work" />
                  <Label htmlFor="work" className="flex items-center gap-2 cursor-pointer font-body">
                    <Briefcase className="h-4 w-4 text-primary" />
                    Work
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer hover:bg-muted transition-colors">
                  <RadioGroupItem value="other" id="other" />
                  <Label htmlFor="other" className="flex items-center gap-2 cursor-pointer font-body">
                    <MapPin className="h-4 w-4 text-primary" />
                    Other
                  </Label>
                </div>
              </div>
            </RadioGroup>
          </div>
        )}

        {/* Progressive Disclosure: Save Button - Only shows when address is typed */}
        {newAddress.trim() && (
          <Button
            type="button"
            onClick={handleSaveAddress}
            disabled={isSaving}
            className="w-full font-body animate-in fade-in duration-200"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save & Use Address"
            )}
          </Button>
        )}
      </div>

      {/* Map Location Picker */}
      <MapLocationPicker
        isOpen={isMapPickerOpen}
        onClose={() => {
          setIsMapPickerOpen(false);
          // Don't clear tempMapAddress on close - user might want to use it
        }}
        autoCloseOnSelect={false}
        onLocationSelect={(location) => {
          setTempMapAddress(location);
          setNewAddress(location.address);
          setAddressCoordinates(location.coordinates);
          onSelectAddress(location.address, location.details);
          toast.success("Address selected. Review and save below or close to use temporarily.");
        }}
        initialLocation={locationData ? { lat: locationData.latitude, lng: locationData.longitude } : undefined}
      />
    </div>
  );
}
