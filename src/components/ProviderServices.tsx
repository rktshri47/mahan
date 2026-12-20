import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Wrench, 
  IndianRupee, 
  CheckCircle, 
  XCircle,
  Star
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ProviderService {
  id: string;
  service_id: string;
  custom_pricing: string | null;
  is_active: boolean;
  service: {
    name: string;
    title: string;
    price_range: string;
    icon: string;
  };
}

interface ProviderServicesProps {
  providerId: string;
  showHeader?: boolean;
}

export const ProviderServices: React.FC<ProviderServicesProps> = ({
  providerId,
  showHeader = true
}) => {
  const [services, setServices] = useState<ProviderService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProviderServices();
  }, [providerId]);

  const fetchProviderServices = async () => {
    try {
      const { data, error } = await supabase
        .from('provider_services')
        .select(`
          *,
          service:services(name, title, price_range, icon)
        `)
        .eq('provider_id', providerId)
        .order('is_active', { ascending: false });

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error('Error fetching provider services:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 bg-muted/30 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (services.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Wrench className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p>No services configured</p>
      </div>
    );
  }

  const activeServices = services.filter(s => s.is_active);
  const inactiveServices = services.filter(s => !s.is_active);

  return (
    <div className="space-y-4">
      {showHeader && (
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              Services Offered
            </h3>
            <p className="text-sm text-muted-foreground">
              {activeServices.length} active, {inactiveServices.length} inactive
            </p>
          </div>
          <Badge variant="outline">
            {services.length} total
          </Badge>
        </div>
      )}

      <div className="space-y-3">
        {activeServices.map((service) => (
          <div
            key={service.id}
            className="flex items-center justify-between p-3 rounded-lg border bg-card"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Wrench className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h4 className="font-medium text-sm">{service.service.title}</h4>
                <p className="text-xs text-muted-foreground">{service.service.name}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-status-completed-bg text-status-completed">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {service.custom_pricing || service.service.price_range}
              </p>
            </div>
          </div>
        ))}

        {inactiveServices.length > 0 && (
          <>
            <Separator />
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-muted-foreground">Inactive Services</h4>
              {inactiveServices.map((service) => (
                <div
                  key={service.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                      <Wrench className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h4 className="font-medium text-sm">{service.service.title}</h4>
                      <p className="text-xs text-muted-foreground">{service.service.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="bg-muted text-muted-foreground">
                      <XCircle className="h-3 w-3 mr-1" />
                      Inactive
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {service.custom_pricing || service.service.price_range}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};