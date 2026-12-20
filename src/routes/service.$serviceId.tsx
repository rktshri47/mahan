import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Clock, IndianRupee, Star, AlertCircle, Home, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { getServiceIcon } from "@/lib/service-icon";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface Service {
  id: string;
  name: string;
  title: string;
  description: string;
  icon: string;
  price_range: string;
  is_popular: boolean | null;
}

interface SubService {
  id: string;
  name: string;
  description: string;
  estimated_time: string;
  price_range: string;
  is_popular: boolean | null;
  is_emergency: boolean | null;
}

function ServiceDetail() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState<Service | null>(null);
  const [subServices, setSubServices] = useState<SubService[]>([]);
  const [relatedServices, setRelatedServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (serviceId) {
      fetchServiceDetails();
    }
  }, [serviceId]);

  const fetchServiceDetails = async () => {
    if (!serviceId) return;
    try {
      setIsLoading(true);

      // Fetch service details
      const { data: serviceData, error: serviceError } = await supabase
        .from("services")
        .select("*")
        .eq("id", serviceId)
        .eq("is_active", true)
        .single();

      if (serviceError) throw serviceError;
      setService(serviceData);

      // Fetch sub-services
      const { data: subServicesData, error: subServicesError } = await supabase
        .from("sub_services")
        .select("*")
        .eq("service_id", serviceId)
        .eq("is_active", true)
        .order("is_popular", { ascending: false })
        .order("name");

      if (subServicesError) throw subServicesError;
      setSubServices(subServicesData || []);

      // Fetch related services (same category or popular)
      const { data: relatedData, error: relatedError } = await supabase
        .from("services")
        .select("*")
        .neq("id", serviceId)
        .eq("is_active", true)
        .order("is_popular", { ascending: false })
        .limit(4);

      if (!relatedError && relatedData) {
        setRelatedServices(relatedData);
      }
    } catch (error: any) {
      console.error("Error fetching service details:", error);
      toast.error("Failed to load service details");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookService = (subServiceId?: string) => {
    const params = new URLSearchParams();
    params.set("service", serviceId!);
    if (subServiceId) {
      params.set("subservice", subServiceId);
    }
    navigate(`/book-service?${params.toString()}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-subtle">
        <Header />
        <main className="py-20">
          <div className="container mx-auto px-4 max-w-6xl">
            <Skeleton className="h-6 w-64 mb-6" />
            <Skeleton className="h-48 w-full mb-8" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-64 w-full" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-gradient-subtle">
        <Header />
        <main className="py-20 flex items-center justify-center min-h-[60vh]">
          <Card className="p-8 text-center max-w-md shadow-card">
            <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2">Service Not Found</h2>
            <p className="text-muted-foreground mb-6">
              The service you're looking for doesn't exist or has been removed.
            </p>
            <Button onClick={() => navigate("/")}>Back to Home</Button>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const ServiceIcon = getServiceIcon(service.icon);

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />
      <main className="py-20">
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Breadcrumb Navigation */}
          <div className="mb-6 animate-fade-in">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/" className="flex items-center gap-1 hover:text-primary transition-colors">
                      <Home className="h-4 w-4" />
                      Home
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator>
                  <ChevronRight className="h-4 w-4" />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/#services" className="hover:text-primary transition-colors">
                      Services
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator>
                  <ChevronRight className="h-4 w-4" />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-semibold">{service.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          {/* Service Header */}
          <Card className="p-6 md:p-8 mb-8 bg-linear-to-br from-primary/5 to-accent/5 shadow-card border-0 animate-fade-in">
            <div className="flex flex-col md:flex-row items-start gap-6">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                <ServiceIcon className="w-10 h-10 md:w-12 md:h-12 text-primary" />
              </div>
              <div className="flex-1 w-full">
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <h1 className="text-3xl md:text-4xl font-heading font-bold bg-gradient-primary bg-clip-text text-transparent">
                    {service.title}
                  </h1>
                  {service.is_popular && (
                    <Badge className="bg-primary text-primary-foreground shadow-soft">
                      <Star className="h-3 w-3 mr-1 fill-current" />
                      Popular
                    </Badge>
                  )}
                </div>
                <p className="text-base md:text-lg font-body text-muted-foreground mb-4">
                  {service.description}
                </p>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="h-5 w-5 text-primary" />
                    <span className="font-medium font-body">{service.price_range}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    <span className="text-sm font-body text-muted-foreground">
                      Various time options available
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Sub-Services Section */}
          <div className="mb-6 animate-fade-in">
            <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-2">
              Available Services
            </h2>
            <p className="font-body text-muted-foreground">
              Choose the specific service you need. Our professionals are ready to help.
            </p>
          </div>

          {subServices.length === 0 ? (
            <Card className="p-12 text-center shadow-card border-0 animate-fade-in">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-heading font-semibold text-foreground mb-2">No Services Available</h3>
              <p className="font-body text-muted-foreground mb-6">
                There are currently no specific services available under this category.
              </p>
              <Button onClick={() => navigate("/")} className="shadow-soft">
                Explore Other Services
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {subServices.map((subService, index) => (
                <Card
                  key={subService.id}
                  className="group hover:shadow-accent hover:-translate-y-1 transition-all duration-300 overflow-hidden border-0 shadow-card animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="text-lg md:text-xl font-heading font-semibold flex-1 group-hover:text-primary transition-colors">
                        {subService.name}
                      </h3>
                      <div className="flex gap-2 shrink-0">
                        {subService.is_popular && (
                          <Badge variant="secondary" className="text-xs">
                            <Star className="h-3 w-3 mr-1 fill-current" />
                            Popular
                          </Badge>
                        )}
                        {subService.is_emergency && (
                          <Badge variant="destructive" className="text-xs">
                            Emergency
                          </Badge>
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-body text-muted-foreground mb-4 line-clamp-2">
                      {subService.description}
                    </p>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 font-body text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>Duration</span>
                        </div>
                        <span className="font-medium font-body">{subService.estimated_time}</span>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2 font-body text-muted-foreground">
                          <IndianRupee className="h-4 w-4" />
                          <span>Price Range</span>
                        </div>
                        <span className="font-medium font-body">{subService.price_range}</span>
                      </div>
                    </div>

                    <Button
                      onClick={() => handleBookService(subService.id)}
                      className="w-full shadow-soft hover:shadow-accent transition-all duration-300"
                    >
                      Book Now
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Quick Book All Button */}
          {subServices.length > 0 && (
            <Card className="p-6 bg-card-gradient shadow-card border-0 animate-fade-in">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-heading font-semibold text-foreground mb-1">Not sure which service?</h3>
                  <p className="text-sm font-body text-muted-foreground">
                    Book a general {service.name} service and our team will help you choose
                  </p>
                </div>
                <Button
                  onClick={() => handleBookService()}
                  variant="outline"
                  size="lg"
                  className="shadow-soft hover:shadow-accent transition-all shrink-0"
                >
                  Book General Service
                </Button>
              </div>
            </Card>
          )}

          {/* Related Services Section */}
          {relatedServices.length > 0 && (
            <div className="mt-12 animate-fade-in">
              <div className="mb-6">
                <h2 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-2">
                  Related Services
                </h2>
                <p className="font-body text-muted-foreground">
                  Explore other services that might interest you
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedServices.map((relatedService, index) => {
                  const RelatedIcon = getServiceIcon(relatedService.icon);
                  return (
                    <Link 
                      key={relatedService.id} 
                      to={`/service/${relatedService.id}`}
                      className="group animate-fade-in"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <Card className="h-full shadow-card hover:shadow-accent hover:-translate-y-1 transition-all duration-300 border-0 cursor-pointer">
                        <div className="p-6 text-center">
                          <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary/20 transition-colors">
                            <RelatedIcon className="w-7 h-7 text-primary" />
                          </div>
                          <h3 className="font-heading font-semibold text-foreground mb-2 group-hover:text-primary transition-colors">
                            {relatedService.title}
                          </h3>
                          <p className="text-xs font-body text-muted-foreground line-clamp-2 mb-3">
                            {relatedService.description}
                          </p>
                          <div className="flex items-center justify-center gap-2 text-xs font-body text-muted-foreground">
                            <IndianRupee className="h-3 w-3" />
                            <span>{relatedService.price_range}</span>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export const Route = createFileRoute("/service/$serviceId")({
  head: () => ({
    meta: [
      { title: "Service details and pricing | Mangal Hands" },
      { name: "description", content: "See what is included, pricing and options for this Mangal Hands home service, then book online." },
      { property: "og:title", content: "Service details and pricing | Mangal Hands" },
      { property: "og:description", content: "See what is included, pricing and options for this Mangal Hands home service, then book online." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ServiceDetail,
});
