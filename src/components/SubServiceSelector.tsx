import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface SubService {
  id: string;
  service_id: string;
  name: string;
  description: string;
  estimated_time: string;
  price_range: string;
  is_popular?: boolean | null;
  is_emergency?: boolean | null;
}

interface SubServiceSelectorProps {
  serviceId: string;
  selectedSubService?: string;
  onSubServiceSelect: (subServiceId: string) => void;
}

const SubServiceSelector = ({ serviceId, selectedSubService, onSubServiceSelect }: SubServiceSelectorProps) => {
  const [subServices, setSubServices] = useState<SubService[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubServices = async () => {
      if (!serviceId) return;
      
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('sub_services')
          .select('*, services!inner(is_active)')
          .eq('service_id', serviceId)
          .eq('is_active', true)
          .eq('services.is_active', true)
          .order('name');

        if (error) throw error;
        setSubServices(data || []);
      } catch (error) {
        console.error('Error fetching sub-services:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSubServices();
  }, [serviceId]);

  if (loading) {
    return <div className="text-center text-muted-foreground">Loading sub-services...</div>;
  }

  if (subServices.length === 0) {
    return <div className="text-center text-muted-foreground">No sub-services available for this service.</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {subServices.map((subService) => {
        const isSelected = selectedSubService === subService.id;
        
        return (
          <Card 
            key={subService.id} 
            className={cn(
              "group cursor-pointer transition-all duration-200 hover:shadow-card hover:-translate-y-1 relative overflow-hidden",
              isSelected && "ring-2 ring-primary shadow-card"
            )}
            onClick={() => onSubServiceSelect(subService.id)}
          >
            {/* Badges */}
            <div className="absolute top-3 right-3 flex gap-2">
              {subService.is_popular && (
                <Badge variant="default" className="text-xs">
                  Popular
                </Badge>
              )}
              {subService.is_emergency && (
                <Badge variant="destructive" className="text-xs">
                  Emergency
                </Badge>
              )}
            </div>
            
            {isSelected && (
              <div className="absolute top-3 left-3 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                <Check className="w-4 h-4 text-primary-foreground" />
              </div>
            )}
            
            <CardHeader className="pb-3">
              <CardTitle className="font-heading text-lg text-foreground pr-16">
                {subService.name}
              </CardTitle>
              <CardDescription className="font-body text-muted-foreground text-sm">
                {subService.description}
              </CardDescription>
            </CardHeader>
            
            <CardContent className="pt-0">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span className="font-body">{subService.estimated_time}</span>
                  </div>
                  {subService.is_emergency && (
                    <div className="flex items-center gap-1 text-destructive">
                      <AlertCircle className="w-4 h-4" />
                      <span className="font-body text-xs">24/7</span>
                    </div>
                  )}
                </div>
                <div className="text-accent font-semibold">
                  <span className="font-body">{subService.price_range}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default SubServiceSelector;