import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Sparkles, 
  Wrench, 
  Zap, 
  Droplets, 
  Scissors, 
  Paintbrush, 
  Car, 
  Laptop,
  Check
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const iconMap = {
  Sparkles,
  Wrench,
  Zap,
  Droplets,
  Scissors,
  Paintbrush,
  Car,
  Laptop
};

interface Service {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: string;
  price_range: string;
  is_popular: boolean | null;
}

interface ServiceSelectorProps {
  selectedService?: string;
  onServiceSelect: (serviceId: string) => void;
}

const ServiceSelector = ({ selectedService, onServiceSelect }: ServiceSelectorProps) => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .eq('is_active', true)
          .order('name');

        if (error) throw error;
        setServices(data || []);
      } catch (error) {
        console.error('Error fetching services:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  if (loading) {
    return (
      <div className="mb-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-4">
            Choose Your <span className="text-primary">Service</span>
          </h2>
          <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto">
            Loading services...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-4">
          Choose Your <span className="text-primary">Service</span>
        </h2>
        <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto">
          Select the service you need and we'll connect you with verified professionals
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {services.map((service) => {
          const IconComponent = iconMap[service.icon as keyof typeof iconMap] || Sparkles;
          const isSelected = selectedService === service.id;
          
          return (
            <Card 
              key={service.id} 
              className={cn(
                "group cursor-pointer transition-all duration-200 hover:shadow-card hover:-translate-y-1 relative overflow-hidden",
                isSelected && "ring-2 ring-primary shadow-card"
              )}
              onClick={() => onServiceSelect(service.id)}
            >
              {service.is_popular && (
                <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs font-body font-medium px-3 py-1 rounded-bl-lg">
                  Popular
                </div>
              )}
              
              {isSelected && (
                <div className="absolute top-2 left-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                  <Check className="w-4 h-4 text-primary-foreground" />
                </div>
              )}
              
              <CardHeader className="text-center pb-3">
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 transition-colors",
                  isSelected ? "bg-primary" : "bg-primary-light group-hover:bg-primary"
                )}>
                  <IconComponent className={cn(
                    "w-6 h-6 transition-colors",
                    isSelected ? "text-primary-foreground" : "text-primary group-hover:text-primary-foreground"
                  )} />
                </div>
                <CardTitle className="font-heading text-base text-foreground">
                  {service.title}
                </CardTitle>
                <CardDescription className="font-body text-muted-foreground text-sm">
                  {service.description}
                </CardDescription>
              </CardHeader>
              
              <CardContent className="text-center pt-0">
                <div className="text-accent font-body font-semibold text-sm">
                  {service.price_range}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ServiceSelector;