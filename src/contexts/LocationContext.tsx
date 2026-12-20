import React, { createContext, useContext, useEffect, useState } from 'react';
import { useGeocoding } from '@/hooks/useGeocoding';
import { toast } from 'sonner';

interface LocationData {
  latitude: number;
  longitude: number;
  address: string;
  city?: string | undefined;
  state?: string | undefined;
}

interface LocationContextType {
  locationData: LocationData | null;
  loading: boolean;
  permissionStatus: 'prompt' | 'granted' | 'denied' | 'unsupported';
  requestLocation: () => Promise<void>;
  updateLocation: (data: LocationData) => void;
  clearLocation: () => void;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const { reverseGeocode } = useGeocoding();

  useEffect(() => {
    // Check if geolocation is supported
    if (!navigator.geolocation) {
      setPermissionStatus('unsupported');
      return;
    }

    // Load cached location from localStorage
    const cachedLocation = localStorage.getItem('mangal_hands_location');
    if (cachedLocation) {
      try {
        setLocationData(JSON.parse(cachedLocation));
      } catch (error) {
        console.error('Error parsing cached location:', error);
        localStorage.removeItem('mangal_hands_location');
      }
    }

    // Check existing permission status
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'geolocation' }).then((result) => {
        setPermissionStatus(result.state === 'granted' ? 'granted' : result.state === 'denied' ? 'denied' : 'prompt');
        
        // If already granted and no cached location, get current location
        if (result.state === 'granted' && !cachedLocation) {
          requestLocation();
        }
      });
    }
  }, []);

  const requestLocation = async () => {
    if (!navigator.geolocation) {
      setPermissionStatus('unsupported');
      toast.error('Geolocation is not supported by this browser');
      return;
    }

    setLoading(true);
    
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
          }
        );
      });

      const { latitude, longitude } = position.coords;
      
      // Reverse geocode to get address
      const addressResult = await reverseGeocode(latitude, longitude);
      
      const newLocationData: LocationData = {
        latitude,
        longitude,
        address: addressResult?.formatted_address || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
        city: addressResult?.city ?? undefined,
        state: addressResult?.state ?? undefined
      };

      setLocationData(newLocationData);
      setPermissionStatus('granted');
      
      // Cache location
      localStorage.setItem('mangal_hands_location', JSON.stringify(newLocationData));
      
      toast.success('Location detected successfully');
    } catch (error: any) {
      console.error('Error getting location:', error);
      
      if (error.code === 1) {
        setPermissionStatus('denied');
        toast.error('Location access denied. You can still enter your address manually.');
      } else if (error.code === 2) {
        toast.error('Unable to determine location. Please check your connection.');
      } else if (error.code === 3) {
        toast.error('Location request timed out. Please try again.');
      } else {
        toast.error('Unable to get your location. You can enter it manually.');
      }
    } finally {
      setLoading(false);
    }
  };

  const updateLocation = (data: LocationData) => {
    setLocationData(data);
    localStorage.setItem('mangal_hands_location', JSON.stringify(data));
  };

  const clearLocation = () => {
    setLocationData(null);
    localStorage.removeItem('mangal_hands_location');
    setPermissionStatus('prompt');
  };

  const value = {
    locationData,
    loading,
    permissionStatus,
    requestLocation,
    updateLocation,
    clearLocation,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}