import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/lib/router-compat";
import { ArrowRight, Play, AlertCircle } from "lucide-react";
import cleaningDemoAsset from "@/assets/cleaning-service-demo.jpg.asset.json";
const cleaningServiceDemo = cleaningDemoAsset.url;

const VideoShowcase = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleVideoLoad = () => {
    setIsLoading(false);
  };

  const handleVideoError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  return (
    <section className="py-16 bg-background relative z-10">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h3 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-4">
            See Our <span className="text-primary">Professionals</span> in Action
          </h3>
          <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto mb-8">
            Watch our certified Mangal Hands professionals deliver exceptional cleaning services 
            with care and attention to detail.
          </p>
        </div>

        {/* Video Container */}
        <div className="max-w-4xl mx-auto relative">
          <div className="relative aspect-video rounded-2xl overflow-hidden shadow-card bg-card">
            {/* Loading Skeleton */}
            {isLoading && (
              <div className="absolute inset-0 z-20">
                <Skeleton className="w-full h-full rounded-2xl" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-white/10 backdrop-blur-xs rounded-full p-4">
                    <Play className="w-12 h-12 text-white" />
                  </div>
                </div>
              </div>
            )}

            {/* Error State */}
            {hasError && (
              <div 
                className="absolute inset-0 z-20 bg-cover bg-center rounded-2xl flex items-center justify-center" 
                style={{ backgroundImage: `url(${cleaningServiceDemo})` }}
              >
                <div className="absolute inset-0 bg-black/50 rounded-2xl"></div>
                <div className="relative z-10 text-white text-center">
                  <AlertCircle className="w-16 h-16 mx-auto mb-4 opacity-90" />
                  <p className="font-body text-lg mb-2">Video unavailable at the moment</p>
                  <div className="flex items-center justify-center gap-2 text-sm opacity-80">
                    <Play className="w-4 h-4" />
                    <span>Service Demo Preview</span>
                  </div>
                </div>
              </div>
            )}

            {/* Video Element */}
            <video 
              className="w-full h-full object-cover"
              controls
              muted
              loop
              poster={cleaningServiceDemo}
              preload="metadata"
              onLoadedData={handleVideoLoad}
              onError={handleVideoError}
            >
              <source src="/videos/cleaning-demo.mp4" type="video/mp4" />
              <source src="/videos/cleaning-demo.webm" type="video/webm" />
              Your browser does not support the video tag.
            </video>
            
            {/* Video Overlay Info */}
            {!isLoading && !hasError && (
              <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/60 to-transparent p-4 md:p-6">
                <div className="text-white">
                  <p className="font-body text-sm mb-1">Professional Floor Cleaning Service</p>
                  <p className="font-body text-xs opacity-90">
                    Our trained professionals use advanced equipment and eco-friendly products
                  </p>
                </div>
              </div>
            )}
          </div>
          
          {/* Call to Action */}
          <div className="text-center mt-8">
            <p className="font-body text-muted-foreground mb-6">
              Experience the Mangal Hands difference - professional, reliable, and trusted service.
            </p>
            <Link to="/book-service">
              <Button 
                size="lg"
                className="bg-primary text-primary-foreground hover:bg-primary/90 font-body shadow-soft"
              >
                Book Your Service Now
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default VideoShowcase;