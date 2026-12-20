import { Button } from "@/components/ui/button";
import { Search, Star, Shield, Clock } from "lucide-react";
import { Link } from "@/lib/router-compat";
import heroAsset from "@/assets/hero-mangal-hands.png.asset.json";
const heroImage = heroAsset.url;

const Hero = () => {
  return (
    <section className="relative bg-linear-to-br from-surface to-background py-20 lg:py-32 overflow-hidden">
      
      <div className="container mx-auto px-4 relative">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div className="text-center lg:text-left">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-heading font-bold text-foreground mb-6 leading-tight">
              Trusted Home Services at Your{" "}
              <span className="text-primary">Fingertips</span>
            </h1>
            
            <p className="text-lg md:text-xl font-body text-muted-foreground mb-8 max-w-xl mx-auto lg:mx-0">
              Connect with verified, ethical professionals for all your home service needs. 
              From cleaning to repairs, we ensure quality service with values that matter.
            </p>

            {/* Trust Indicators */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-6 mb-8">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-muted rounded-lg">
                  <Shield className="w-5 h-5 text-muted-foreground" />
                </div>
                <span className="font-body text-sm font-medium text-foreground">Verified Professionals</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-muted rounded-lg">
                  <Star className="w-5 h-5 text-muted-foreground" />
                </div>
                <span className="font-body text-sm font-medium text-foreground">4.8+ Rating</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-muted rounded-lg">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                </div>
                <span className="font-body text-sm font-medium text-foreground">Same Day Service</span>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link to="/book-service">
                <Button 
                  size="lg" 
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-body text-lg px-8 py-3 w-full sm:w-auto"
                >
                  Book Service Now
                </Button>
              </Link>
              <a href="#services">
                <Button 
                  variant="outline" 
                  size="lg"
                  className="font-body text-lg px-8 py-3 w-full sm:w-auto"
                >
                  <Search className="w-5 h-5 mr-2" />
                  Browse Services
                </Button>
              </a>
            </div>
          </div>

          {/* Right Content - Hero Image */}
          <div className="relative">
            <div className="relative rounded-2xl overflow-hidden shadow-card">
              <img 
                src={heroImage} 
                alt="Happy Mangal Hands service providers in branded orange t-shirts celebrating with balloons" 
                className="w-full h-auto object-cover"
              />
              {/* Overlay Stats */}
              <div className="absolute bottom-6 left-6 right-6">
                <div className="bg-white/95 backdrop-blur-xs rounded-xl p-4 shadow-card">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-xl font-heading font-bold text-foreground">10K+</div>
                      <div className="text-sm font-body text-muted-foreground">Happy Customers</div>
                    </div>
                    <div className="border-x border-border">
                      <div className="text-xl font-heading font-bold text-primary">500+</div>
                      <div className="text-sm font-body text-muted-foreground">Verified Providers</div>
                    </div>
                    <div>
                      <div className="text-xl font-heading font-bold text-foreground">25+</div>
                      <div className="text-sm font-body text-muted-foreground">Service Types</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;