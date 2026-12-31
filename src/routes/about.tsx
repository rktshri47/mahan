import { createFileRoute } from "@tanstack/react-router";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { CONTACT_INFO } from "@/lib/contact";
import { Badge } from "@/components/ui/badge";
import { 
  Heart, 
  Users, 
  Shield, 
  Award, 
  Clock, 
  MapPin,
  Phone,
  Mail,
  CheckCircle
} from "lucide-react";

const About = () => {
  const values = [
    {
      icon: <Heart className="w-8 h-8 text-primary" />,
      title: "Compassionate Service",
      description: "We approach every job with genuine care and understanding, treating your home as if it were our own."
    },
    {
      icon: <Shield className="w-8 h-8 text-primary" />,
      title: "Trust & Security",
      description: "All our service providers are thoroughly vetted, background-checked, and insured for your peace of mind."
    },
    {
      icon: <Award className="w-8 h-8 text-primary" />,
      title: "Quality Excellence",
      description: "We maintain the highest standards of service quality through continuous training and customer feedback."
    },
    {
      icon: <Users className="w-8 h-8 text-primary" />,
      title: "Community First",
      description: "Every service booked contributes to our social initiatives, creating positive impact in communities."
    }
  ];

  const stats = [
    { number: "50,000+", label: "Happy Customers" },
    { number: "1,000+", label: "Verified Providers" },
    { number: "25+", label: "Cities Served" },
    { number: "99%", label: "Customer Satisfaction" }
  ];

  const milestones = [
    {
      year: "2020",
      title: "Founded",
      description: "Started with a vision to revolutionize home services in India"
    },
    {
      year: "2021",
      title: "Expansion",
      description: "Expanded to 10 major cities across India"
    },
    {
      year: "2022", 
      title: "Mangal Man Initiative",
      description: "Launched our social responsibility program"
    },
    {
      year: "2023",
      title: "50K Milestone",
      description: "Reached 50,000 satisfied customers"
    },
    {
      year: "2024",
      title: "Innovation",
      description: "Introduced AI-powered service matching and quality assurance"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-8">
        {/* Hero Section */}
        <section className="container mx-auto px-4 py-16">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-4xl md:text-6xl font-heading font-bold mb-6">
              About <span className="text-primary">Mangal</span>
              <span className="text-accent"> Hands</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
              We're more than just a service platform. We're a community of trusted professionals 
              dedicated to making your life easier while creating positive social impact.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Badge variant="secondary" className="px-4 py-2 text-sm">
                <CheckCircle className="w-4 h-4 mr-2" />
                Trusted by 50,000+ Families
              </Badge>
              <Badge variant="secondary" className="px-4 py-2 text-sm">
                <Shield className="w-4 h-4 mr-2" />
                100% Verified Providers
              </Badge>
              <Badge variant="secondary" className="px-4 py-2 text-sm">
                <Heart className="w-4 h-4 mr-2" />
                Social Impact Driven
              </Badge>
            </div>
          </div>
        </section>

        {/* Mission Section */}
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-heading font-bold mb-6">Our Mission</h2>
                <p className="text-lg text-muted-foreground mb-6 leading-relaxed">
                  To transform the home services industry by connecting families with trusted, 
                  skilled professionals while empowering service providers and contributing 
                  to community development.
                </p>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  Every service booked through Mangal Hands contributes to our social initiatives, 
                  including education support, healthcare access, and community development programs.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-6">
                {stats.map((stat, index) => (
                  <Card key={index} className="text-center p-6">
                    <CardContent className="p-0">
                      <div className="text-3xl font-bold text-primary mb-2">{stat.number}</div>
                      <div className="text-sm text-muted-foreground">{stat.label}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-heading font-bold mb-4">Our Values</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                These core values guide everything we do and shape the experience 
                for our customers and service providers.
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {values.map((value, index) => (
                <Card key={index} className="text-center p-6 hover:shadow-lg transition-shadow">
                  <CardContent className="p-0">
                    <div className="mb-4 flex justify-center">{value.icon}</div>
                    <h3 className="text-xl font-semibold mb-3">{value.title}</h3>
                    <p className="text-muted-foreground">{value.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Journey Section */}
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-heading font-bold mb-4">Our Journey</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                From a small startup to a trusted platform serving thousands of families across India.
              </p>
            </div>
            <div className="max-w-4xl mx-auto">
              <div className="space-y-8">
                {milestones.map((milestone, index) => (
                  <div key={index} className="flex items-center gap-6">
                    <div className="shrink-0 w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-primary font-bold text-sm">{milestone.year}</span>
                    </div>
                    <Card className="flex-1 p-6">
                      <CardContent className="p-0">
                        <h3 className="text-xl font-semibold mb-2">{milestone.title}</h3>
                        <p className="text-muted-foreground">{milestone.description}</p>
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Contact Info Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-heading font-bold mb-4">Get in Touch</h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Have questions? We'd love to hear from you. Reach out to our team.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <Card className="text-center p-8">
                <CardContent className="p-0">
                  <Phone className="w-8 h-8 text-primary mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Call Us</h3>
                  <a href={CONTACT_INFO.phoneHref} className="text-muted-foreground hover:text-primary transition-colors">
                    {CONTACT_INFO.phoneDisplay}
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">Mon-Sun, 8AM-10PM</p>
                </CardContent>
              </Card>
              <Card className="text-center p-8">
                <CardContent className="p-0">
                  <Mail className="w-8 h-8 text-primary mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Email Us</h3>
                  <a href={CONTACT_INFO.emailHref} className="text-muted-foreground hover:text-primary transition-colors">
                    {CONTACT_INFO.email}
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">We reply within 24 hours</p>
                </CardContent>
              </Card>
              <Card className="text-center p-8">
                <CardContent className="p-0">
                  <MapPin className="w-8 h-8 text-primary mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Visit Us</h3>
                  <p className="text-muted-foreground">{CONTACT_INFO.location}</p>
                  <p className="text-sm text-muted-foreground mt-1">Verified local professionals</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Mangal Hands - Our Mission and Values" },
      { name: "description", content: "Learn how Mangal Hands connects families with verified, ethical home service professionals." },
      { property: "og:title", content: "About Mangal Hands - Our Mission and Values" },
      { property: "og:description", content: "Learn how Mangal Hands connects families with verified, ethical home service professionals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});
