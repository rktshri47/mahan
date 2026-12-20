import { Heart, Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/lib/router-compat";

const Footer = () => {
  return (
    <footer className="bg-foreground text-background">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          {/* Company Info */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-hero-gradient rounded-full flex items-center justify-center">
                <Heart className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="text-2xl font-heading font-bold">Mangal Hands</span>
            </div>
            <p className="font-body text-background/80 max-w-md">
              Trusted home services with ethical values. We connect you with verified 
              professionals while contributing to social causes through every booking.
            </p>
            <div className="flex space-x-4">
              <Button variant="ghost" size="sm" className="text-background hover:text-primary hover:bg-background/10">
                <Facebook className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-background hover:text-primary hover:bg-background/10">
                <Twitter className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-background hover:text-primary hover:bg-background/10">
                <Instagram className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm" className="text-background hover:text-primary hover:bg-background/10">
                <Linkedin className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Quick Links</h3>
            <ul className="space-y-3 font-body">
              <li><a href="#about" className="text-background/80 hover:text-primary transition-colors">About Us</a></li>
              <li><a href="#services" className="text-background/80 hover:text-primary transition-colors">Our Services</a></li>
              <li><a href="#careers" className="text-background/80 hover:text-primary transition-colors">Careers</a></li>
              <li><a href="#partner" className="text-background/80 hover:text-primary transition-colors">Become a Partner</a></li>
              <li><Link to="/blog" className="text-background/80 hover:text-primary transition-colors">Blog</Link></li>
              <li><a href="#help" className="text-background/80 hover:text-primary transition-colors">Help Center</a></li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Popular Services</h3>
            <ul className="space-y-3 font-body">
              <li><a href="#cleaning" className="text-background/80 hover:text-primary transition-colors">House Cleaning</a></li>
              <li><a href="#plumbing" className="text-background/80 hover:text-primary transition-colors">Plumbing</a></li>
              <li><a href="#electrical" className="text-background/80 hover:text-primary transition-colors">Electrical</a></li>
              <li><a href="#beauty" className="text-background/80 hover:text-primary transition-colors">Beauty Services</a></li>
              <li><a href="#appliance" className="text-background/80 hover:text-primary transition-colors">Appliance Repair</a></li>
            </ul>
          </div>

          {/* Contact & Newsletter */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Get in Touch</h3>
            <div className="space-y-3 mb-6">
              <div className="flex items-center space-x-3 font-body text-background/80">
                <Phone className="w-5 h-5 text-primary" />
                <span>+91 9876543210</span>
              </div>
              <div className="flex items-center space-x-3 font-body text-background/80">
                <Mail className="w-5 h-5 text-primary" />
                <span>support@mangalhands.com</span>
              </div>
              <div className="flex items-center space-x-3 font-body text-background/80">
                <MapPin className="w-5 h-5 text-primary" />
                <span>Mumbai, Maharashtra</span>
              </div>
            </div>
            
            <div>
              <h4 className="font-body font-medium mb-3">Subscribe to Updates</h4>
              <div className="flex space-x-2">
                <Input 
                  placeholder="Enter your email" 
                  className="bg-background/10 border-background/20 text-background placeholder:text-background/60"
                />
                <Button className="bg-primary hover:bg-primary-dark">
                  Subscribe
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-background/20 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="font-body text-background/80 text-center md:text-left">
              © 2024 Mangal Hands. All rights reserved. Built with ❤️ for ethical service.
            </div>
            <div className="flex space-x-6 font-body text-sm">
              <a href="#privacy" className="text-background/80 hover:text-primary transition-colors">Privacy Policy</a>
              <a href="#terms" className="text-background/80 hover:text-primary transition-colors">Terms of Service</a>
              <a href="#cookies" className="text-background/80 hover:text-primary transition-colors">Cookie Policy</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;