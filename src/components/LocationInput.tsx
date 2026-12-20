import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { MapPin, Loader2 } from 'lucide-react';
import { useGeocoding } from '@/hooks/useGeocoding';
import { toast } from 'sonner';
import { INDIAN_STATES, getCitiesByState } from '@/data/indianLocations';

interface LocationInputProps {
  onLocationChange: (location: {
    address: string;
    city: string;
    state: string;
    coordinates: { lat: number; lng: number };
    serviceRadius: number;
  }) => void;
  initialLocation?: {
    address?: string;
    city?: string;
    state?: string;
    serviceRadius?: number;
  };
}

const SERVICE_RADIUS_OPTIONS = [
  { value: 5, label: '5 km' },
  { value: 10, label: '10 km' },
  { value: 15, label: '15 km' },
  { value: 20, label: '20 km' },
  { value: 25, label: '25 km' },
];

export function LocationInput({ onLocationChange, initialLocation }: LocationInputProps) {
  const [address, setAddress] = useState(initialLocation?.address || '');
  const [city, setCity] = useState(initialLocation?.city || '');
  const [state, setState] = useState(initialLocation?.state || '');
  const [serviceRadius, setServiceRadius] = useState(initialLocation?.serviceRadius || 10);
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  
  const { geocodeAddress, reverseGeocode, loading } = useGeocoding();

  // Update available cities when state changes
  useEffect(() => {
    if (state) {
      const cities = getCitiesByState(state);
      setAvailableCities(cities);
      // Clear city if it's not available in the new state
      if (city && !cities.includes(city)) {
        setCity('');
      }
    } else {
      setAvailableCities([]);
      setCity('');
    }
  }, [state]);

  const handleAddressValidation = async () => {
    if (!address.trim() || !city.trim() || !state.trim()) {
      toast.error('Please fill in all location fields');
      return;
    }

    const fullAddress = `${address}, ${city}, ${state}, India`;
    const result = await geocodeAddress(fullAddress);
    
    if (result) {
      const locationData = {
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        coordinates: {
          lat: result.latitude,
          lng: result.longitude
        },
        serviceRadius
      };
      
      onLocationChange(locationData);
      toast.success('Location validated successfully');
    } else {
      toast.error('Could not validate address. Please check and try again.');
    }
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by this browser');
      return;
    }

    setIsGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const coordinates = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          
          // Try to reverse geocode to get address details
          const reverseResult = await reverseGeocode(coordinates.lat, coordinates.lng);
          
          if (reverseResult) {
            setState(reverseResult.state || '');
            setCity(reverseResult.city || '');
            setAddress(reverseResult.formatted_address || 'Current Location');
          }
          
          onLocationChange({
            address: reverseResult?.formatted_address || 'Current Location',
            city: reverseResult?.city || 'Auto-detected',
            state: reverseResult?.state || 'Auto-detected',
            coordinates,
            serviceRadius
          });
          
          toast.success('Location detected successfully');
        } catch (error) {
          toast.error('Could not process current location');
        } finally {
          setIsGeolocating(false);
        }
      },
      (error) => {
        setIsGeolocating(false);
        toast.error('Could not get current location. Please enter manually.');
      }
    );
  };

  const isFormValid = address.trim() && city.trim() && state.trim();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="state">State *</Label>
          <Select value={state} onValueChange={setState}>
            <SelectTrigger>
              <SelectValue placeholder="Select your state" />
            </SelectTrigger>
            <SelectContent className="bg-background border shadow-lg z-50">
              {INDIAN_STATES.map((stateName) => (
                <SelectItem key={stateName} value={stateName}>
                  {stateName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="city">City *</Label>
          <Select value={city} onValueChange={setCity} disabled={!state}>
            <SelectTrigger>
              <SelectValue placeholder={state ? "Select your city" : "Select state first"} />
            </SelectTrigger>
            <SelectContent className="bg-background border shadow-lg z-50">
              {availableCities.map((cityName) => (
                <SelectItem key={cityName} value={cityName}>
                  {cityName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Service Address *</Label>
        <Input
          id="address"
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Enter your business/service address"
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="serviceRadius">Service Radius *</Label>
          <Select value={serviceRadius.toString()} onValueChange={(value) => setServiceRadius(parseInt(value))}>
            <SelectTrigger>
              <SelectValue placeholder="Select service radius" />
            </SelectTrigger>
            <SelectContent className="bg-background border shadow-lg z-50">
              {SERVICE_RADIUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value.toString()}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label>Quick Actions</Label>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCurrentLocation}
              disabled={isGeolocating}
            >
              {isGeolocating ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4 mr-1" />
              )}
              Use Current
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddressValidation}
              disabled={loading || !isFormValid}
            >
              {loading ? (
                <Loader2 className="w-4 h-4 mr-1 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4 mr-1" />
              )}
              Validate
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}