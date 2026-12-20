import { createFileRoute } from "@tanstack/react-router";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Users, BookOpen, Home, Utensils, Stethoscope } from "lucide-react";
import { Link } from "@/lib/router-compat";

const Mangalman = () => {
  const initiatives = [
    {
      icon: BookOpen,
      title: "Education Support",
      description: "Providing scholarships and educational resources to underprivileged children",
      impact: "200+ students supported annually"
    },
    {
      icon: Stethoscope,
      title: "Healthcare Access",
      description: "Free medical camps and healthcare services in rural communities",
      impact: "500+ families receive free healthcare"
    },
    {
      icon: Home,
      title: "Housing Projects",
      description: "Building homes and improving living conditions for homeless families",
      impact: "50+ homes built this year"
    },
    {
      icon: Utensils,
      title: "Food Security",
      description: "Daily meal programs and food distribution drives",
      impact: "1000+ meals served daily"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        {/* Hero Section */}
        <section className="bg-linear-to-br from-primary/10 to-accent/10 py-20">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-4xl mx-auto">
              <div className="inline-flex items-center space-x-2 bg-primary/10 rounded-full px-4 py-2 mb-6">
                <Heart className="w-5 h-5 text-primary" />
                <span className="font-body text-primary font-medium">Mangalman Initiative</span>
              </div>
              
              <h1 className="text-4xl md:text-5xl font-heading font-bold text-foreground mb-6">
                Service with <span className="text-primary">Purpose</span>
              </h1>
              
              <p className="text-xl font-body text-muted-foreground mb-8 leading-relaxed">
                Mangalman represents our commitment to ethical business practices and social responsibility. 
                Named after the Sanskrit word meaning "auspicious person," our initiative ensures that 
                every service booked contributes to meaningful social change in our communities.
              </p>
            </div>
          </div>
        </section>

        {/* Mission Section */}
        <section className="py-20 bg-background">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-12 items-center mb-16">
              <div>
                <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-6">
                  Our <span className="text-primary">Mission</span>
                </h2>
                <p className="text-lg font-body text-muted-foreground mb-6 leading-relaxed">
                  We believe that business success should drive social impact. Through Mangalman, 
                  we commit 25% of our profits to community development programs, focusing on 
                  education, healthcare, housing, and food security.
                </p>
                <p className="text-lg font-body text-muted-foreground leading-relaxed">
                  Every time you book a service with Mangal Hands, you become part of a movement 
                  that values integrity, compassion, and community upliftment above pure profit.
                </p>
              </div>
              
              <div className="bg-primary-light rounded-2xl p-8">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="text-3xl font-heading font-bold text-primary mb-2">₹2.5L+</div>
                    <div className="font-body text-sm text-muted-foreground">Total Donated</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-heading font-bold text-primary mb-2">1,000+</div>
                    <div className="font-body text-sm text-muted-foreground">Lives Impacted</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-heading font-bold text-primary mb-2">50+</div>
                    <div className="font-body text-sm text-muted-foreground">Projects Funded</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-heading font-bold text-primary mb-2">25%</div>
                    <div className="font-body text-sm text-muted-foreground">Profits Donated</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Initiatives Section */}
        <section className="py-20 bg-primary-light">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
                Our <span className="text-primary">Initiatives</span>
              </h2>
              <p className="text-lg font-body text-muted-foreground max-w-3xl mx-auto">
                Through focused programs, we address the most pressing needs in our communities, 
                creating sustainable change that lasts.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {initiatives.map((initiative, index) => {
                const IconComponent = initiative.icon;
                return (
                  <Card key={index} className="shadow-card hover:shadow-soft transition-shadow duration-300">
                    <CardContent className="p-8">
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center shrink-0">
                          <IconComponent className="w-6 h-6 text-primary-foreground" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-xl font-heading font-bold text-foreground mb-3">
                            {initiative.title}
                          </h3>
                          <p className="font-body text-muted-foreground mb-4 leading-relaxed">
                            {initiative.description}
                          </p>
                          <div className="inline-flex items-center bg-primary/10 rounded-full px-3 py-1">
                            <span className="font-body text-sm text-primary font-medium">
                              {initiative.impact}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20 bg-background">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
                How Your Service <span className="text-primary">Creates Impact</span>
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-heading font-bold text-primary-foreground">1</span>
                </div>
                <h3 className="text-xl font-heading font-bold text-foreground mb-3">You Book a Service</h3>
                <p className="font-body text-muted-foreground">
                  Choose from our range of quality home services provided by verified professionals.
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-heading font-bold text-primary-foreground">2</span>
                </div>
                <h3 className="text-xl font-heading font-bold text-foreground mb-3">We Allocate Funds</h3>
                <p className="font-body text-muted-foreground">
                  25% of the service fee automatically goes to our Mangalman social impact fund.
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-heading font-bold text-primary-foreground">3</span>
                </div>
                <h3 className="text-xl font-heading font-bold text-foreground mb-3">Communities Benefit</h3>
                <p className="font-body text-muted-foreground">
                  Your contribution directly funds education, healthcare, housing, and food programs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-linear-to-br from-primary/10 to-accent/10">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-6">
                Join the <span className="text-primary">Mangalman Movement</span>
              </h2>
              <p className="text-lg font-body text-muted-foreground mb-8">
                Every service you book creates a ripple effect of positive change. 
                Together, we can build stronger, more compassionate communities.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/book-service">
                  <Button 
                    size="lg"
                    className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-soft font-body text-lg px-8"
                  >
                    <Heart className="w-5 h-5 mr-2" />
                    Book Your Service Today
                  </Button>
                </Link>
                <Link to="/">
                  <Button 
                    variant="outline" 
                    size="lg"
                    className="border-2 border-primary text-primary hover:bg-primary hover:text-primary-foreground font-body text-lg px-8"
                  >
                    Back to Home
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export const Route = createFileRoute("/mangalman")({
  head: () => ({
    meta: [
      { title: "Mangalman - Service Professionals of Mangal Hands" },
      { name: "description", content: "Meet the Mangalman: verified, trained professionals who deliver Mangal Hands home services." },
      { property: "og:title", content: "Mangalman - Service Professionals of Mangal Hands" },
      { property: "og:description", content: "Meet the Mangalman: verified, trained professionals who deliver Mangal Hands home services." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Mangalman,
});
