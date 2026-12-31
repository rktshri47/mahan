import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { geocodeAddressFn, reverseGeocodeFn, autocompleteAddressFn } from '@/lib/geo.functions';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

// Location lookups need a signed-in user; signed-out visitors simply get no result.
const isSignedIn = async () => !!(await supabase.auth.getSession()).data.session;

interface GeocodeResult {
  latitude: number;
  longitude: number;
  formatted_address: string;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
}

interface AutocompleteSuggestion {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
}

export function useGeocoding() {
  const [loading, setLoading] = useState(false);
  const geocodeFn = useServerFn(geocodeAddressFn);
  const reverseFn = useServerFn(reverseGeocodeFn);
  const autocompleteFn = useServerFn(autocompleteAddressFn);

  const geocodeAddress = async (address: string): Promise<GeocodeResult | null> => {
    if (!(await isSignedIn())) return null;
    setLoading(true);
    try {
      const data = await geocodeFn({ data: { address } });
      const error = data.error;

      if (error) {
        console.error('Geocoding error:', error);
        toast.error('Unable to find location. Please check your address and try again.');
        return null;
      }

      if (!data?.result) {
        toast.error('No results found for this address');
        return null;
      }

      return data.result;
    } catch (error) {
      console.error('Geocoding error:', error);
      toast.error('Location service temporarily unavailable. Please try again.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const reverseGeocode = async (lat: number, lng: number): Promise<GeocodeResult | null> => {
    if (!(await isSignedIn())) return null;
    setLoading(true);
    try {
      const data = await reverseFn({ data: { lat, lng } });
      const error = data.error;

      if (error) {
        console.error('Reverse geocoding error:', error);
        // Silent fail for reverse geocoding - don't show toast for background operations
        return null;
      }

      return data.result;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      // Silent fail - reverse geocoding is often a background operation
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getAutocompleteSuggestions = async (input: string): Promise<AutocompleteSuggestion[]> => {
    if (input.length < 3 || !(await isSignedIn())) return [];

    try {
      const data = await autocompleteFn({ data: { input } });

      return data.suggestions || [];
    } catch (error) {
      console.debug('Autocomplete error:', error);
      // Gracefully degrade - return empty array so user can continue typing
      return [];
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    return Math.round(distance * 10) / 10; // Round to 1 decimal place
  };

  return {
    loading,
    geocodeAddress,
    reverseGeocode,
    getAutocompleteSuggestions,
    calculateDistance
  };
}