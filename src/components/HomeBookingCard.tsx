import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CONTACT_INFO } from "@/lib/contact";

const HomeBookingCard = () => (
  <section aria-labelledby="home-book-title" className="bg-background py-8 sm:py-12">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-primary/15 bg-primary/5 p-5 sm:p-8">
        <h2 id="home-book-title" className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Book a service
        </h2>
        <p className="mt-2 max-w-xl font-body text-sm leading-relaxed text-muted-foreground sm:text-base">
          Any doubt or clarification? Talk to our team and we will guide you to the right service.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild size="lg" className="h-12 rounded-full px-6 font-body text-sm">
            <Link to="/book-service">
              Book a service
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 rounded-full bg-card px-6 font-body text-sm">
            <a href={CONTACT_INFO.phoneHref}>
              <Phone className="size-4 shrink-0" aria-hidden="true" />
              Call {CONTACT_INFO.phoneDisplay}
            </a>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 rounded-full bg-card px-6 font-body text-sm">
            <a href={CONTACT_INFO.whatsappHref} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
              WhatsApp
            </a>
          </Button>
        </div>
      </div>
    </div>
  </section>
);

export default HomeBookingCard;
