import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@/lib/router-compat";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import * as LucideIcons from "lucide-react";

interface Service {
  id: string;
  title: string;
  description: string;
  icon: string;
  price_range: string;
  is_popular: boolean | null;
}

const ServiceCardSkeleton = () => (
  <Card className="group hover:shadow-card transition-all duration-300">
    <CardHeader className="text-center pb-4">
      <Skeleton className="w-16 h-16 rounded-full mx-auto mb-4" />
      <Skeleton className="h-6 w-3/4 mx-auto mb-2" />
      <Skeleton className="h-4 w-full mb-1" />
      <Skeleton className="h-4 w-5/6 mx-auto" />
    </CardHeader>
    <CardContent className="text-center">
      <Skeleton className="h-5 w-24 mx-auto mb-4" />
      <Skeleton className="h-10 w-full" />
    </CardContent>
  </Card>
);

const ServicesGrid = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [expandLoading, setExpandLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPopularServices();
    fetchTotalCount();
  }, []);

  const fetchTotalCount = async () => {
    try {
      const { count } = await supabase
        .from("services")
        .select("*", { count: 'exact', head: true })
        .eq("is_active", true);
      setTotalCount(count || 0);
    } catch (error) {
      console.error("Error fetching total count:", error);
    }
  };

  const fetchPopularServices = async () => {
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .eq("is_popular", true)
        .order("title", { ascending: true })
        .limit(8);

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllServices = async () => {
    setExpandLoading(true);
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("title", { ascending: true });

      if (error) throw error;
      setServices(data || []);
      setShowAll(true);
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setExpandLoading(false);
    }
  };

  const handleToggleView = () => {
    if (showAll) {
      fetchPopularServices();
      setShowAll(false);
    } else {
      fetchAllServices();
    }
  };

  const handleViewDetails = (serviceId: string) => {
    navigate(`/service/${serviceId}`);
  };

  const handleBookNow = (serviceId: string) => {
    if (user) {
      // User is logged in, go directly to booking with service pre-selected
      navigate(`/book-service?service=${serviceId}`);
    } else {
      // User not logged in, redirect to auth with service context
      navigate('/login', { state: { serviceId, from: '/book-service' } });
    }
  };

  const getIconComponent = (iconName: string) => {
    const Icon = (LucideIcons as any)[iconName];
    return Icon || LucideIcons.Sparkles;
  };
  return (
    <section id="services" className="py-20 bg-background">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
            Our <span className="text-primary">Services</span>
          </h2>
          <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto">
            From routine maintenance to emergency repairs, our verified professionals 
            are ready to serve you with integrity and excellence.
          </p>
        </div>

        {/* Count Indicator */}
        {!loading && (
          <div className="text-center mb-6">
            <p className="text-sm font-body text-muted-foreground">
              {showAll 
                ? `Showing all ${totalCount} services (A-Z)`
                : `Showing ${services.length} popular services`
              }
            </p>
          </div>
        )}

        {/* Services Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
            {Array.from({ length: 8 }).map((_, index) => (
              <ServiceCardSkeleton key={index} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12 animate-fade-in">
            {services.map((service) => {
              const IconComponent = getIconComponent(service.icon);
              return (
                <Card 
                  key={service.id} 
                  className="group hover:shadow-card transition-all duration-300 hover:-translate-y-1 cursor-pointer relative overflow-hidden"
                >
                  {service.is_popular && (
                    <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-xs font-body font-medium px-3 py-1 rounded-bl-lg">
                      Popular
                    </div>
                  )}
                  
                  <CardHeader className="text-center pb-4">
                    <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary transition-colors">
                      <IconComponent className="w-8 h-8 text-muted-foreground group-hover:text-primary-foreground transition-colors" />
                    </div>
                    <CardTitle className="font-heading text-lg text-foreground">
                      {service.title}
                    </CardTitle>
                    <CardDescription className="font-body text-muted-foreground">
                      {service.description}
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent className="text-center">
                    <div className="text-muted-foreground font-body font-semibold mb-4">
                      {service.price_range}
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="outline" 
                        className="flex-1 font-body"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetails(service.id);
                        }}
                      >
                        View Details
                      </Button>
                      <Button 
                        variant="outline"
                        className="flex-1 font-body"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleBookNow(service.id);
                        }}
                      >
                        Book Now
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* View All / Show Less Button */}
        {!loading && totalCount > services.length && !showAll && (
          <div className="text-center mb-16">
            <Button 
              variant="outline" 
              size="lg"
              onClick={handleToggleView}
              disabled={expandLoading}
              className="font-body text-lg px-8"
            >
              {expandLoading ? (
                <>Loading all services...</>
              ) : (
                <>
                  View All Services
                  <ChevronDown className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </div>
        )}

        {showAll && !loading && (
          <div className="text-center mb-16">
            <Button 
              variant="outline" 
              size="lg"
              onClick={handleToggleView}
              className="font-body text-lg px-8"
            >
              Show Less
              <ChevronUp className="w-5 h-5 ml-2" />
            </Button>
          </div>
        )}

      </div>
    </section>
  );
};

export default ServicesGrid;