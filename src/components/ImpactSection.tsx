import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, Users, Handshake, TrendingUp, CheckCircle } from "lucide-react";
import { Link } from "@/lib/router-compat";

const ImpactSection = () => {
  const stats = [
    {
      icon: CheckCircle,
      number: "10,000+",
      label: "Services Completed",
      description: "Across all neighborhoods"
    },
    {
      icon: Users,
      number: "1,000+",
      label: "Families Supported",
      description: "Through our programs"
    },
    {
      icon: Handshake,
      number: "50+",
      label: "Community Projects",
      description: "Funded this year"
    },
    {
      icon: TrendingUp,
      number: "25%",
      label: "Of Profits Donated",
      description: "To social causes"
    }
  ];

  return (
    <section className="py-20 bg-surface">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-2 bg-primary/10 rounded-full px-4 py-2 mb-4">
            <Heart className="w-5 h-5 text-primary" />
            <span className="font-body text-primary font-medium">Social Impact</span>
          </div>
          
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mb-4">
            Your Service Creates <span className="text-primary">Social Change</span>
          </h2>
          
          <p className="text-lg font-body text-muted-foreground max-w-3xl mx-auto mb-8">
            Every booking you make contributes to our Mangalman initiative, supporting 
            underprivileged communities and spreading the values of selfless service. 
            Together, we're building a better society.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {stats.map((stat, index) => {
            const IconComponent = stat.icon;
            return (
              <Card key={index} className="text-center shadow-card hover:shadow-soft transition-shadow duration-300">
                <CardContent className="p-6">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <IconComponent className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <div className="text-3xl font-heading font-bold text-foreground mb-2">
                    {stat.number}
                  </div>
                  <div className="font-body font-semibold text-foreground mb-1">
                    {stat.label}
                  </div>
                  <div className="font-body text-sm text-muted-foreground">
                    {stat.description}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* CTA Section */}
        <div className="bg-white rounded-2xl p-8 md:p-12 shadow-card">
          <div className="text-center max-w-3xl mx-auto">
            <h3 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-4">
              Be Part of Something Greater
            </h3>
            <p className="font-body text-muted-foreground mb-8">
              When you choose Mangal Hands, you're not just getting quality service – 
              you're joining a movement that believes in ethical business practices and 
              giving back to society. Every service helps fund education, healthcare, 
              and community development programs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/book-service">
                <Button 
                  size="lg"
                  className="bg-primary hover:bg-primary-dark shadow-soft font-body text-lg px-8"
                >
                  <Heart className="w-5 h-5 mr-2" />
                  Book Your First Service
                </Button>
              </Link>
              <Link to="/mangalman">
                <Button 
                  variant="outline" 
                  size="lg"
                  className="font-body text-lg px-8"
                >
                  Learn About Mangalman
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ImpactSection;