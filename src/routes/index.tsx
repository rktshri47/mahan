import { createFileRoute } from "@tanstack/react-router";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import ServicesGrid from "@/components/ServicesGrid";
import VideoShowcase from "@/components/VideoShowcase";
import ImpactSection from "@/components/ImpactSection";
import BlogPreview from "@/components/BlogPreview";
import Footer from "@/components/Footer";
import LocationPermissionBanner from "@/components/LocationPermissionBanner";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <LocationPermissionBanner />
      <main>
        <Hero />
        <ServicesGrid />
        <VideoShowcase />
        <ImpactSection />
        <BlogPreview />
      </main>
      <Footer />
    </div>
  );
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mangal Hands - Trusted Home Services at Your Fingertips" },
      { name: "description", content: "Book verified home services with Mangal Hands. From cleaning to plumbing, beauty to repairs - trusted professionals with ethical values." },
      { property: "og:title", content: "Mangal Hands - Trusted Home Services at Your Fingertips" },
      { property: "og:description", content: "Book verified home services with Mangal Hands. From cleaning to plumbing, beauty to repairs - trusted professionals with ethical values." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
