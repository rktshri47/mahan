import { useState } from 'react';
import { MapPin, X, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLocation } from '@/contexts/LocationContext';

const LocationPermissionBanner = () => {
  const [dismissed, setDismissed] = useState(false);
  const { locationData, loading, permissionStatus, requestLocation } = useLocation();

  // Don't show if already have location, permission denied, unsupported, or dismissed
  if (locationData || permissionStatus === 'denied' || permissionStatus === 'unsupported' || dismissed) {
    return null;
  }

  return (
    <Card className="m-4 border-primary/20 bg-linear-to-r from-primary/5 to-accent/5">
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-primary/10">
              <MapPin className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-heading font-semibold text-foreground text-sm mb-1">
                Enable Location for Better Service
              </h3>
              <p className="text-xs text-muted-foreground font-body">
                We'll show you nearby providers and make booking faster. Your location stays private and secure.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={requestLocation}
              disabled={loading}
              size="sm"
              className="text-xs"
            >
              {loading ? (
                <>
                  <div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin mr-2" />
                  Getting Location...
                </>
              ) : (
                <>
                  <Shield className="w-3 h-3 mr-2" />
                  Allow Location
                </>
              )}
            </Button>
            
            <Button
              onClick={() => setDismissed(true)}
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground p-1"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default LocationPermissionBanner;