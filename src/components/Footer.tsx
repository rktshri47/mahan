import { Mail, Phone, MapPin, MessageCircle, Smartphone } from "lucide-react";
import { Link } from "@/lib/router-compat";
import mangalHandsLogo from "@/assets/mangal-hands-logo.png.asset.json";
import { CONTACT_INFO } from "@/lib/contact";

const Footer = () => {
  return (
    <footer className="bg-foreground text-background">
      <div className="container mx-auto px-4 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 mb-10">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <img
                src={mangalHandsLogo.url}
                alt="Mangal Hands logo"
                className="h-11 w-11 rounded-lg bg-background p-1 object-contain shrink-0"
              />
              <span className="text-2xl font-heading font-bold">Mangal Hands</span>
            </div>
            <p className="font-body text-sm leading-relaxed text-background/80 max-w-sm">
              A verified expertise network connecting you with ethically screened professionals for
              pooja, Vastu, and home services.
            </p>
            <a
              href={CONTACT_INFO.playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 rounded-lg border border-background/25 bg-background/10 px-4 py-2.5 text-left transition-colors hover:bg-background/20"
            >
              <Smartphone className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              <span className="leading-tight">
                <span className="block text-[11px] uppercase tracking-wider text-background/70">
                  Get it on
                </span>
                <span className="block font-heading text-sm font-semibold text-background">
                  Google Play
                </span>
              </span>
            </a>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Quick Links</h3>
            <ul className="space-y-2.5 font-body text-sm">
              <li><Link to="/book-service" className="text-background/80 hover:text-primary transition-colors">Book a Service</Link></li>
              <li><Link to="/about" className="text-background/80 hover:text-primary transition-colors">About Us</Link></li>
              <li><Link to="/provider/register" className="text-background/80 hover:text-primary transition-colors">Become a Partner</Link></li>
              <li><Link to="/membership" className="text-background/80 hover:text-primary transition-colors">Membership</Link></li>
              <li><Link to="/blog" className="text-background/80 hover:text-primary transition-colors">Blog</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Get in Touch</h3>
            <div className="space-y-3 font-body text-sm">
              <a href={CONTACT_INFO.phoneHref} className="flex items-center space-x-3 text-background/80 hover:text-primary transition-colors">
                <Phone className="w-4 h-4 text-primary shrink-0" />
                <span>{CONTACT_INFO.phoneDisplay}</span>
              </a>
              <a href={CONTACT_INFO.whatsappHref} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-3 text-background/80 hover:text-primary transition-colors">
                <MessageCircle className="w-4 h-4 text-primary shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
              <a href={CONTACT_INFO.emailHref} className="flex items-center space-x-3 text-background/80 hover:text-primary transition-colors">
                <Mail className="w-4 h-4 text-primary shrink-0" />
                <span>{CONTACT_INFO.email}</span>
              </a>
              <div className="flex items-center space-x-3 text-background/80">
                <MapPin className="w-4 h-4 text-primary shrink-0" />
                <span>{CONTACT_INFO.location}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-background/20 pt-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-3 text-sm font-body text-background/75">
            <div className="text-center md:text-left">
              {CONTACT_INFO.copyright}
            </div>
            <div>
              Built for trust · Engineered for Bharat
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;