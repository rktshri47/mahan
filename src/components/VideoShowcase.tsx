import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router-compat";
import { ArrowRight } from "lucide-react";
import cleaningDemoAsset from "@/assets/cleaning-service-demo.jpg.asset.json";

const cleaningServiceDemo = cleaningDemoAsset.url;

const VideoShowcase = () => {
  return (
    <section className="py-16 bg-background relative z-10">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h3 className="text-2xl md:text-3xl font-heading font-bold text-foreground mb-4">
            See Our <span className="text-primary">Professionals</span> in Action
          </h3>
          <p className="text-lg font-body text-muted-foreground max-w-2xl mx-auto mb-8">
            Our certified Mangal Hands professionals deliver exceptional cleaning services
            with care and attention to detail.
          </p>
        </div>

        <div className="max-w-4xl mx-auto relative">
          <div className="relative aspect-video rounded-2xl overflow-hidden shadow-card bg-card">
            <img
              src={cleaningServiceDemo}
              alt="A Mangal Hands professional carefully cleaning a customer's home"
              width={1280}
              height={720}
              loading="lazy"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/60 to-transparent p-4 md:p-6">
              <div className="text-white">
                <p className="font-body text-sm mb-1">Professional Floor Cleaning Service</p>
                <p className="font-body text-xs opacity-90">
                  Our trained professionals use advanced equipment and eco-friendly products
                </p>
              </div>
            </div>
          </div>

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
