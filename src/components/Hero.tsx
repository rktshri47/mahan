import { Button } from "@/components/ui/button";
import { ArrowRight, CalendarDays, MessageCircle } from "lucide-react";
import { Link } from "@/lib/router-compat";
import heroAsset from "@/assets/mangal-hero-diya.jpg.asset.json";

const Hero = () => {
  return (
    <section aria-labelledby="home-intro-title" className="relative overflow-hidden bg-linear-to-br from-primary/5 via-surface to-background">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-20">
        <div className="grid items-center gap-8 md:grid-cols-12 md:gap-6 lg:gap-10">
          <div className="min-w-0 md:col-span-7">
            <p className="mb-5 flex items-center gap-3 font-body text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              Tradition meets trust
              <span aria-hidden="true" className="h-px w-12 bg-primary/40" />
            </p>
            <h1 id="home-intro-title" className="max-w-2xl font-heading text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Pooja and home projects,<br />
              <span className="text-primary">done right.</span>
            </h1>
            <p className="mt-5 max-w-xl font-body text-base leading-relaxed text-muted-foreground sm:text-lg lg:text-xl">
              One trusted partner for pooja, family occasions, Vastu and the spaces you call home.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className="h-12 rounded-full px-6 font-body text-sm shadow-card">
                <Link to="/book-service">
                  <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                  Book a Service
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 rounded-full bg-card px-6 font-body text-sm">
                <a href="https://wa.me/918299680646?text=Namaste%20Mangal%20Hands!%20Mujhe%20aapki%20service%20ke%20baare%20mein%20jaankari%20chahiye." target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                  Chat on WhatsApp
                </a>
              </Button>
            </div>
          </div>
          <div className="mx-auto w-full max-w-md md:col-span-5 md:max-w-none">
            <img
              src={heroAsset.url}
              alt="A glowing diya with marigold flowers and green leaves"
              width={845}
              height={460}
              fetchPriority="high"
              className="h-auto w-full object-contain [mask-image:radial-gradient(ellipse_75%_80%_at_50%_50%,black_50%,transparent_100%)]"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
