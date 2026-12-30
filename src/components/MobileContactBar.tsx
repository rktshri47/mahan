import { MessageCircle, Phone } from "lucide-react";
import { CONTACT_INFO } from "@/lib/contact";

/** Phones only: keeps WhatsApp and Call one tap away at the bottom of the screen. */
const MobileContactBar = () => (
  <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md md:hidden">
    <div className="grid grid-cols-2 gap-2 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <a
        href={CONTACT_INFO.whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-status-success font-body text-sm font-semibold text-primary-foreground"
      >
        <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
        WhatsApp
      </a>
      <a
        href={CONTACT_INFO.phoneHref}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-primary bg-card font-body text-sm font-semibold text-primary"
      >
        <Phone className="size-4 shrink-0" aria-hidden="true" />
        Call
      </a>
    </div>
  </div>
);

export default MobileContactBar;
