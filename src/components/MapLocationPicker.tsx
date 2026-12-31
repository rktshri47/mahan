import React, { useState, useEffect, useRef, useCallback, memo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose, DrawerFooter } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, Navigation, Loader2, X, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { useGeocoding } from '@/hooks/useGeocoding';
import { useIsMobile } from '@/hooks/use-mobile';
import type { AddressDetails } from '@/lib/service-cities';
import { useLocation } from '@/contexts/LocationContext';

const toDetails = (result: { city?: string | null; state?: string | null; postal_code?: string | null }): AddressDetails => ({
  city: result.city ?? null,
  state: result.state ?? null,
  postal_code: result.postal_code ?? null,
});

let mapsScript: Promise<void> | null = null;

/** Loads the Maps JavaScript API once; resolves when Google calls back. */
function loadGoogleMaps(apiKey: string): Promise<void> {
  if (window.google?.maps?.Map) return Promise.resolve();
  mapsScript ??= new Promise<void>((resolve, reject) => {
    window.__mhMapsReady = () => resolve();
    const channel: unknown = import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID'];
    const script = document.createElement('script');
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${apiKey}&loading=async&callback=__mhMapsReady&language=en&region=IN` +
      (typeof channel === 'string' && channel ? `&channel=${channel}` : '');
    script.async = true;
    script.onerror = () => {
      mapsScript = null;
      reject(new Error('Failed to load Google Maps'));
    };
    document.head.appendChild(script);
  });
  return mapsScript;
}

interface MapLocationPickerProps {
  onLocationSelect: (location: {
    address: string;
    coordinates: { lat: number; lng: number };
    details?: AddressDetails | undefined;
  }) => void;
  initialLocation?: { lat: number; lng: number } | undefined;
  isOpen: boolean;
  onClose: () => void;
  autoCloseOnSelect?: boolean;
}

interface MapContentProps {
  mapContainer: React.RefObject<HTMLDivElement | null>;
  mapError: string | null;
  manualAddressMode: boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  handleSearchAddress: () => void;
  isSearching: boolean;
  handleUseCurrentLocation: () => void;
  locationLoading: boolean;
  isLoadingMap: boolean;
  currentAddress: string;
  onClose: () => void;
  handleConfirmLocation: () => void;
  currentLocation: { lat: number; lng: number } | null;
  debugInfo: {
    hasApiKey: boolean;
    containerReady: boolean;
    containerDimensions: string;
    lastError: string;
  };
  showDebug: boolean;
  setShowDebug: (show: boolean) => void;
  isMobile: boolean;
}

// Extract MapContent as a separate memoized component to prevent focus loss
const MapContent = memo(({
  mapContainer,
  mapError,
  manualAddressMode,
  searchQuery,
  setSearchQuery,
  handleSearchAddress,
  isSearching,
  handleUseCurrentLocation,
  locationLoading,
  isLoadingMap,
  currentAddress,
  onClose,
  handleConfirmLocation,
  currentLocation,
  debugInfo,
  showDebug,
  setShowDebug,
  isMobile,
}: MapContentProps) => (
  <div className="flex flex-col h-full">
    {/* Scrollable Content Area */}
    <div className="flex-1 overflow-y-auto space-y-4 px-4 pt-4 pb-4">
      {/* Debug Info (Collapsible) */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowDebug(!showDebug)}
          className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          {showDebug ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          {showDebug ? 'Hide' : 'Show'} debug info
        </button>
        {showDebug && (
          <div className="text-xs bg-muted p-3 rounded-lg space-y-1 font-mono">
            <div>API Key: {debugInfo.hasApiKey ? '✓ Loaded' : '✗ Not loaded'}</div>
            <div>Container: {debugInfo.containerReady ? '✓ Ready' : '✗ Not ready'}</div>
            <div>Dimensions: {debugInfo.containerDimensions}</div>
            {debugInfo.lastError && <div className="text-destructive">Error: {debugInfo.lastError}</div>}
          </div>
        )}
      </div>

      {mapError && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg space-y-2">
          <p className="text-sm font-medium text-destructive">Map Unavailable</p>
          <p className="text-xs text-muted-foreground">{mapError}</p>
          <p className="text-xs text-muted-foreground">
            You can still enter your address manually below and search for it.
          </p>
        </div>
      )}

      <div className="flex gap-2">
        <Input
          autoFocus
          placeholder={manualAddressMode ? "Enter your address manually..." : "Search for a location..."}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !manualAddressMode && handleSearchAddress()}
          className="flex-1"
        />
        {!manualAddressMode && (
          <>
            <Button 
              onClick={handleSearchAddress} 
              size="icon" 
              variant="outline" 
              title="Search"
              disabled={isSearching}
            >
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MapPin className="h-4 w-4" />
              )}
            </Button>
            <Button
              onClick={handleUseCurrentLocation}
              size="icon"
              variant="outline"
              disabled={locationLoading}
              title="Use Current Location"
            >
              {locationLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Navigation className="h-4 w-4" />
              )}
            </Button>
          </>
        )}
      </div>

      {!manualAddressMode && (
        <div className={`relative w-full ${isMobile ? 'h-[250px] sm:h-[300px]' : 'h-[500px]'} rounded-lg overflow-hidden border`}>
          {isLoadingMap && (
            <div className="absolute inset-0 flex items-center justify-center bg-muted z-10">
              <div className="text-center space-y-2">
                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                <p className="text-sm text-muted-foreground">Loading map...</p>
              </div>
            </div>
          )}
          <div ref={mapContainer} className="w-full h-full" />
        </div>
      )}

      {currentAddress && (
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm font-medium mb-1">Selected Location:</p>
          <p className="text-sm text-muted-foreground">{currentAddress}</p>
        </div>
      )}
    </div>

    {/* Action Buttons - Desktop: Sticky bar, Mobile: DrawerFooter */}
    {!isMobile ? (
      <div className="sticky bottom-0 bg-background border-t p-4 flex gap-2">
        <Button variant="outline" onClick={onClose} className="flex-1">
          Cancel
        </Button>
        <Button 
          onClick={handleConfirmLocation} 
          className="flex-1" 
          disabled={manualAddressMode ? !searchQuery.trim() : !currentLocation}
        >
          {manualAddressMode ? "Use This Address" : "Confirm Location"}
        </Button>
      </div>
    ) : null}
  </div>
));

MapContent.displayName = 'MapContent';

export function MapLocationPicker({
  onLocationSelect,
  initialLocation,
  isOpen,
  onClose,
  autoCloseOnSelect = true,
}: MapLocationPickerProps) {
  const isMobile = useIsMobile();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.Marker | null>(null);
  const [googleApiKey, setGoogleApiKey] = useState<string>('');
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(
    initialLocation || null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoadingMap, setIsLoadingMap] = useState(false);
  const [currentAddress, setCurrentAddress] = useState("");
  const [currentDetails, setCurrentDetails] = useState<AddressDetails | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [manualAddressMode, setManualAddressMode] = useState(false);
  const [containerReady, setContainerReady] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [debugInfo, setDebugInfo] = useState({
    hasApiKey: false,
    containerReady: false,
    containerDimensions: '0x0',
    lastError: '',
  });
  const { reverseGeocode, geocodeAddress } = useGeocoding();
  const { locationData, requestLocation, loading: locationLoading } = useLocation();

  // The browser key comes with the Google Maps connection
  useEffect(() => {
    const apiKey: unknown = import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY'];
    if (typeof apiKey === 'string' && apiKey) {
      setGoogleApiKey(apiKey);
      setDebugInfo(prev => ({ ...prev, hasApiKey: true }));
    } else {
      const errorMsg = 'Map service unavailable';
      setMapError(errorMsg);
      setDebugInfo(prev => ({ ...prev, lastError: errorMsg }));
      setManualAddressMode(true);
    }
  }, []);

  // Check if container is ready
  useEffect(() => {
    if (isOpen && mapContainer.current) {
      const element = mapContainer.current;
      const rect = element.getBoundingClientRect();
      const ready = rect.width > 0 && rect.height > 0;
      
      setContainerReady(ready);
      setDebugInfo(prev => ({
        ...prev,
        containerReady: ready,
        containerDimensions: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
      }));
      
      if (ready) {
        console.log('[GoogleMaps] Container ready:', { width: rect.width, height: rect.height });
      }
    } else {
      setContainerReady(false);
      setDebugInfo(prev => ({
        ...prev,
        containerReady: false,
        containerDimensions: '0x0',
      }));
    }
  }, [isOpen]);

  // Fallback: switch to manual mode if container never becomes ready
  useEffect(() => {
    if (isOpen && !containerReady && !manualAddressMode) {
      const timeout = setTimeout(() => {
        if (!containerReady && isOpen) {
          console.error('[GoogleMaps] Container never became ready, switching to manual mode');
          const errorMsg = 'Map view unavailable. Please enter your address manually.';
          setMapError(errorMsg);
          setDebugInfo(prev => ({ ...prev, lastError: errorMsg }));
          setManualAddressMode(true);
        }
      }, 10000);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [isOpen, containerReady, manualAddressMode]);

  // Initialize Google Map when container is ready and API key is available
  useEffect(() => {
    if (!isOpen || !containerReady || !googleApiKey || map.current || manualAddressMode) {
      console.log('[GoogleMaps] Skipping initialization:', {
        isOpen,
        containerReady,
        hasApiKey: !!googleApiKey,
        hasMap: !!map.current,
        manualMode: manualAddressMode
      });
      return;
    }

    if (!mapContainer.current) {
      console.log('[GoogleMaps] Map container ref not available');
      return;
    }

    console.log('[GoogleMaps] Starting map initialization...');
    setIsLoadingMap(true);
    setMapError(null);

    let isCleanedUp = false;
    let initTimeout: NodeJS.Timeout;

    loadGoogleMaps(googleApiKey)
      .then(() => {
        if (isCleanedUp || !mapContainer.current || !window.google) return;

        console.log('[GoogleMaps] Script loaded successfully');

        // Use initial location, user location, or default to center of India
        const startLat = currentLocation?.lat || locationData?.latitude || 20.5937;
        const startLng = currentLocation?.lng || locationData?.longitude || 78.9629;

        const newMap = new window.google.maps.Map(mapContainer.current, {
          center: { lat: startLat, lng: startLng },
          zoom: currentLocation ? 15 : 5,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: true,
          clickableIcons: false,
        });

        // Create draggable marker
        const newMarker = new window.google.maps.Marker({
          position: { lat: startLat, lng: startLng },
          map: newMap,
          draggable: true,
          title: 'Selected Location'
        });

        // Handle marker drag
        newMarker.addListener('dragend', async () => {
          const position = newMarker.getPosition();
          if (!position) return;

          const lat = position.lat();
          const lng = position.lng();
          console.log('[GoogleMaps] Marker dragged to:', { lat, lng });

          setCurrentLocation({ lat, lng });

          try {
            const result = await reverseGeocode(lat, lng);
            if (result) {
              setCurrentAddress(result.formatted_address);
              setCurrentDetails(toDetails(result));
            }
          } catch (err) {
            console.error('[GoogleMaps] Reverse geocode error:', err);
          }
        });

        // Handle map click
        newMap.addListener('click', async (e: google.maps.MapMouseEvent) => {
          if (!e.latLng) return;

          const lat = e.latLng.lat();
          const lng = e.latLng.lng();
          console.log('[GoogleMaps] Map clicked at:', { lat, lng });

          newMarker.setPosition(e.latLng);
          setCurrentLocation({ lat, lng });

          try {
            const result = await reverseGeocode(lat, lng);
            if (result) {
              setCurrentAddress(result.formatted_address);
              setCurrentDetails(toDetails(result));
            }
          } catch (err) {
            console.error('[GoogleMaps] Reverse geocode error:', err);
          }
        });

        // Get initial address
        reverseGeocode(startLat, startLng)
          .then((result) => {
            if (result) {
              setCurrentAddress(result.formatted_address);
              setCurrentDetails(toDetails(result));
            }
          })
          .catch((err) => {
            console.error('[GoogleMaps] Initial reverse geocode error:', err);
          });

        map.current = newMap;
        marker.current = newMarker;
        setIsLoadingMap(false);

        console.log('[GoogleMaps] Initialization complete');
      })
      .catch((error) => {
        if (isCleanedUp) return;

        console.error('[GoogleMaps] Error loading map:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const errorMsg = `Failed to load map: ${errorMessage}`;
        setMapError(errorMsg);
        setDebugInfo(prev => ({ ...prev, lastError: errorMsg }));
        setIsLoadingMap(false);
        setManualAddressMode(true);
        toast.error('Could not load map. Please enter address manually.');
      });

    // Timeout after 10 seconds
    initTimeout = setTimeout(() => {
      if (isLoadingMap && !isCleanedUp) {
        console.error('[GoogleMaps] Initialization timeout');
        const errorMsg = 'Map loading timed out. You can enter address manually.';
        setMapError(errorMsg);
        setDebugInfo(prev => ({ ...prev, lastError: errorMsg }));
        setManualAddressMode(true);
        setIsLoadingMap(false);
      }
    }, 10000);

    // Cleanup
    return () => {
      console.log('[GoogleMaps] Cleanup');
      isCleanedUp = true;
      clearTimeout(initTimeout);
      
      if (marker.current) {
        marker.current.setMap(null);
        marker.current = null;
      }
      map.current = null;
    };
  }, [isOpen, containerReady, googleApiKey, manualAddressMode, currentLocation, locationData, reverseGeocode, isLoadingMap]);

  const handleUseCurrentLocation = useCallback(async () => {
    if (locationData) {
      const newLocation = { lat: locationData.latitude, lng: locationData.longitude };
      setCurrentLocation(newLocation);
      setCurrentAddress(locationData.address);
      setCurrentDetails({ city: locationData.city ?? null, state: locationData.state ?? null, postal_code: null });
      
      if (map.current && marker.current) {
        map.current.panTo({ lat: locationData.latitude, lng: locationData.longitude });
        map.current.setZoom(15);
        marker.current.setPosition({ lat: locationData.latitude, lng: locationData.longitude });
      }
    } else {
      await requestLocation();
    }
  }, [locationData, requestLocation]);

  const handleSearchAddress = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const result = await geocodeAddress(searchQuery);
      if (result) {
        const newLocation = { lat: result.latitude, lng: result.longitude };
        setCurrentLocation(newLocation);
        setCurrentAddress(result.formatted_address);
              setCurrentDetails(toDetails(result));
        
        if (map.current && marker.current) {
          map.current.panTo({ lat: result.latitude, lng: result.longitude });
          map.current.setZoom(16);
          marker.current.setPosition({ lat: result.latitude, lng: result.longitude });
        }
        toast.success("Location found!");
      } else {
        toast.error("Location not found. Try a different search term.");
      }
    } catch (error) {
      console.error("[GoogleMaps] Search error:", error);
      toast.error("Search failed. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleConfirmLocation = () => {
    if (manualAddressMode && searchQuery.trim()) {
      // Allow manual address entry when map fails
      onLocationSelect({
        address: searchQuery,
        coordinates: currentLocation || { lat: 0, lng: 0 },
      });
      if (autoCloseOnSelect) {
        onClose();
      }
      toast.success("Address saved (manual entry)");
    } else if (currentLocation && currentAddress) {
      onLocationSelect({
        address: currentAddress,
        coordinates: currentLocation,
        details: currentDetails ?? undefined,
      });
      if (autoCloseOnSelect) {
        onClose();
      }
    } else {
      toast.error("Please select a location or enter an address");
    }
  };

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
        <DrawerContent className="h-[95vh] flex flex-col">
          <DrawerHeader className="shrink-0">
            <DrawerTitle>Select Location on Map</DrawerTitle>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon" className="absolute right-4 top-4">
                <X className="h-4 w-4" />
              </Button>
            </DrawerClose>
          </DrawerHeader>
          <div className="flex-1 overflow-hidden">
            <MapContent
              mapContainer={mapContainer}
              mapError={mapError}
              manualAddressMode={manualAddressMode}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              handleSearchAddress={handleSearchAddress}
              isSearching={isSearching}
              handleUseCurrentLocation={handleUseCurrentLocation}
              locationLoading={locationLoading}
              isLoadingMap={isLoadingMap}
              currentAddress={currentAddress}
              onClose={onClose}
              handleConfirmLocation={handleConfirmLocation}
              currentLocation={currentLocation}
              debugInfo={debugInfo}
              showDebug={showDebug}
              setShowDebug={setShowDebug}
              isMobile={isMobile}
            />
          </div>
          <DrawerFooter className="shrink-0">
            <div className="flex gap-2 w-full">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={handleConfirmLocation} 
                className="flex-1" 
                disabled={manualAddressMode ? !searchQuery.trim() : !currentLocation}
              >
                {manualAddressMode ? "Use This Address" : "Confirm Location"}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-3xl max-h-[90vh]" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Select Location on Map</DialogTitle>
          <DialogDescription>
            Search for a location or drag the marker on the map to select your address.
          </DialogDescription>
        </DialogHeader>
        <MapContent
          mapContainer={mapContainer}
          mapError={mapError}
          manualAddressMode={manualAddressMode}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          handleSearchAddress={handleSearchAddress}
          isSearching={isSearching}
          handleUseCurrentLocation={handleUseCurrentLocation}
          locationLoading={locationLoading}
          isLoadingMap={isLoadingMap}
          currentAddress={currentAddress}
          onClose={onClose}
          handleConfirmLocation={handleConfirmLocation}
          currentLocation={currentLocation}
          debugInfo={debugInfo}
          showDebug={showDebug}
          setShowDebug={setShowDebug}
          isMobile={isMobile}
        />
      </DialogContent>
    </Dialog>
  );
}
