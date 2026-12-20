import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Save, IndianRupee } from 'lucide-react';
import { getServiceIcon } from '@/lib/service-icon';

interface Service {
  id: string;
  name: string;
  title: string;
  icon: string;
  is_active: boolean;
}

const emptyCharge = (serviceId: string): ServiceCharge => ({
  service_id: serviceId,
  booking_charge: 0,
  description: null,
  is_active: true,
});

interface ServiceCharge {
  id?: string;
  service_id: string;
  booking_charge: number;
  description: string | null;
  is_active: boolean;
}

export function ServiceChargesManagement() {
  const [services, setServices] = useState<Service[]>([]);
  const [charges, setCharges] = useState<Record<string, ServiceCharge>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchServicesAndCharges();
  }, []);

  const fetchServicesAndCharges = async () => {
    try {
      setLoading(true);
      
      // Fetch all services
      const { data: servicesData, error: servicesError } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (servicesError) throw servicesError;

      // Fetch existing charges
      const { data: chargesData, error: chargesError } = await supabase
        .from('service_category_charges')
        .select('*');

      if (chargesError) throw chargesError;

      setServices(servicesData || []);

      // Map charges by service_id
      const chargesMap: Record<string, ServiceCharge> = {};
      (chargesData || []).forEach((charge) => {
        chargesMap[charge.service_id] = charge;
      });

      // Initialize missing charges with defaults
      (servicesData || []).forEach((service) => {
        if (!chargesMap[service.id]) {
          chargesMap[service.id] = {
            service_id: service.id,
            booking_charge: 99,
            description: null,
            is_active: false,
          };
        }
      });

      setCharges(chargesMap);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load service charges',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCharge = async (serviceId: string) => {
    const charge = charges[serviceId];
    if (!charge) return;

    try {
      setSaving(serviceId);

      if (charge.id) {
        // Update existing
        const { error } = await supabase
          .from('service_category_charges')
          .update({
            booking_charge: charge.booking_charge,
            description: charge.description,
            is_active: charge.is_active,
          })
          .eq('id', charge.id);

        if (error) throw error;
      } else {
        // Insert new
        const { data, error } = await supabase
          .from('service_category_charges')
          .insert({
            service_id: serviceId,
            booking_charge: charge.booking_charge,
            description: charge.description,
            is_active: charge.is_active,
          })
          .select()
          .single();

        if (error) throw error;

        // Update local state with new ID
        setCharges((prev) => ({
          ...prev,
          [serviceId]: { ...(prev[serviceId] ?? emptyCharge(serviceId)), id: data.id },
        }));
      }

      toast({
        title: 'Success',
        description: 'Booking charge saved successfully',
      });
    } catch (error) {
      console.error('Error saving charge:', error);
      toast({
        title: 'Error',
        description: 'Failed to save booking charge',
        variant: 'destructive',
      });
    } finally {
      setSaving(null);
    }
  };

  const updateCharge = (serviceId: string, updates: Partial<ServiceCharge>) => {
    setCharges((prev) => ({
      ...prev,
      [serviceId]: { ...(prev[serviceId] ?? emptyCharge(serviceId)), ...updates },
    }));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-48" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-heading font-bold text-foreground mb-2">
          Service Booking Charges
        </h2>
        <p className="font-body text-muted-foreground">
          Configure booking charges for each service category. These charges are collected upfront to confirm bookings.
        </p>
      </div>

      <div className="grid gap-6">
        {services.map((service) => {
          const charge = charges[service.id];
          if (!charge) return null;

          const ServiceIcon = getServiceIcon(service.icon);

          return (
            <Card key={service.id} className="shadow-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <ServiceIcon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="font-heading">{service.title}</CardTitle>
                      <CardDescription className="font-body">{service.name}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Badge variant={charge.is_active ? 'default' : 'outline'}>
                      {charge.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor={`charge-${service.id}`} className="font-body">
                      Booking Charge (₹)
                    </Label>
                    <div className="relative mt-1.5">
                      <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id={`charge-${service.id}`}
                        type="number"
                        min="50"
                        max="500"
                        value={charge.booking_charge}
                        onChange={(e) =>
                          updateCharge(service.id, {
                            booking_charge: parseFloat(e.target.value),
                          })
                        }
                        className="pl-10 font-body"
                      />
                    </div>
                  </div>

                  <div className="flex items-end">
                    <div className="flex items-center space-x-3">
                      <Switch
                        id={`active-${service.id}`}
                        checked={charge.is_active}
                        onCheckedChange={(checked) =>
                          updateCharge(service.id, { is_active: checked })
                        }
                      />
                      <Label htmlFor={`active-${service.id}`} className="font-body cursor-pointer">
                        Enable booking charge
                      </Label>
                    </div>
                  </div>
                </div>

                <div>
                  <Label htmlFor={`desc-${service.id}`} className="font-body">
                    Description (Optional)
                  </Label>
                  <Textarea
                    id={`desc-${service.id}`}
                    placeholder="Explain why this charge is required..."
                    value={charge.description || ''}
                    onChange={(e) =>
                      updateCharge(service.id, { description: e.target.value })
                    }
                    className="mt-1.5 font-body"
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={() => handleSaveCharge(service.id)}
                    disabled={saving === service.id}
                    className="bg-primary hover:bg-primary-dark"
                  >
                    {saving === service.id ? (
                      <>Saving...</>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
