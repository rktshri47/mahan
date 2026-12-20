import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { MembershipPlans } from '@/components/MembershipPlans';
import { MembershipCard } from '@/components/MembershipCard';
import { useMembership } from '@/hooks/useMembership';
import { Skeleton } from '@/components/ui/skeleton';
import { Crown, Check, Sparkles } from 'lucide-react';
import { useNavigate } from '@/lib/router-compat';

function Membership() {
  const { membership, loading, isPro } = useMembership();
  const navigate = useNavigate();

  const handlePurchaseComplete = () => {
    // Redirect to dashboard after purchase
    setTimeout(() => {
      navigate('/dashboard');
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />

      <main className="py-20">
        <div className="container mx-auto px-4 max-w-6xl">
          {/* Hero Section */}
          <div className="text-center mb-12 animate-fade-in">
            <div className="w-20 h-20 bg-hero-gradient rounded-full flex items-center justify-center mx-auto mb-6">
              <Crown className="w-10 h-10 text-primary-foreground" />
            </div>
            <h1 className="text-4xl md:text-5xl font-heading font-bold bg-gradient-primary bg-clip-text text-transparent mb-4">
              Become a Pro Member
            </h1>
            <p className="text-xl font-body text-muted-foreground max-w-2xl mx-auto">
              Unlock exclusive benefits and save on every booking with our Pro membership plans
            </p>
          </div>

          {/* Benefits Section */}
          <div className="grid md:grid-cols-3 gap-6 mb-12 animate-fade-in">
            <div className="text-center p-6 rounded-lg bg-card-gradient shadow-card">
              <div className="w-16 h-16 bg-primary-light rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-heading font-bold text-foreground mb-2">
                No Booking Charges
              </h3>
              <p className="text-sm font-body text-muted-foreground">
                Skip booking charges on all services and save on every appointment
              </p>
            </div>

            <div className="text-center p-6 rounded-lg bg-card-gradient shadow-card">
              <div className="w-16 h-16 bg-accent-light rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-accent" />
              </div>
              <h3 className="text-lg font-heading font-bold text-foreground mb-2">
                Priority Support
              </h3>
              <p className="text-sm font-body text-muted-foreground">
                Get faster response times and dedicated customer support
              </p>
            </div>

            <div className="text-center p-6 rounded-lg bg-card-gradient shadow-card">
              <div className="w-16 h-16 bg-primary-light rounded-full flex items-center justify-center mx-auto mb-4">
                <Crown className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-lg font-heading font-bold text-foreground mb-2">
                Exclusive Offers
              </h3>
              <p className="text-sm font-body text-muted-foreground">
                Access member-only deals and early booking on new services
              </p>
            </div>
          </div>

          {/* Membership Content */}
          {loading ? (
            <div className="space-y-6">
              <Skeleton className="h-64 w-full" />
              <div className="grid md:grid-cols-2 gap-6">
                <Skeleton className="h-96" />
                <Skeleton className="h-96" />
              </div>
            </div>
          ) : isPro && membership ? (
            <div className="max-w-2xl mx-auto animate-fade-in">
              <MembershipCard membership={membership} />
            </div>
          ) : (
            <div className="animate-fade-in">
              <MembershipPlans onPurchaseComplete={handlePurchaseComplete} />
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export const Route = createFileRoute("/membership")({
  head: () => ({
    meta: [
      { title: "Pro Membership | Mangal Hands" },
      { name: "description", content: "Join Mangal Hands Pro for member discounts and priority home service bookings." },
      { property: "og:title", content: "Pro Membership | Mangal Hands" },
      { property: "og:description", content: "Join Mangal Hands Pro for member discounts and priority home service bookings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <ProtectedRoute>
      <Membership />
    </ProtectedRoute>
  ),
});
