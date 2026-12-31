import { createFileRoute, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import HomeCategories from "@/components/HomeCategories";
import HowItWorks from "@/components/HowItWorks";
import HomeBookingCard from "@/components/HomeBookingCard";
import BlogPreview from "@/components/BlogPreview";
import Footer from "@/components/Footer";
import LocationPermissionBanner from "@/components/LocationPermissionBanner";
import MobileContactBar from "@/components/MobileContactBar";
import { serviceCatalogueQuery } from "@/lib/service-categories";

const TITLE = "Mangal Hands — Pooja, Vastu and Family Functions in Lucknow";
const DESCRIPTION =
  "Book verified experts for pooja and Vedic rituals, Vastu and family functions with Mangal Hands, your trusted partner in Lucknow.";

const Index = () => {
  const { data: groups } = useSuspenseQuery(serviceCatalogueQuery);

  return (
    <div className="min-h-screen bg-background pb-16 md:pb-0">
      <Header />
      <LocationPermissionBanner />
      <main>
        <Hero />
        <HomeCategories groups={groups} />
        <HowItWorks />
        <HomeBookingCard />
        <BlogPreview />
      </main>
      <Footer />
      <MobileContactBar />
    </div>
  );
};

const HomeError = ({ reset }: ErrorComponentProps) => {
  const router = useRouter();
  return (
    <div className="min-h-screen bg-background pb-16 md:pb-0">
      <Header />
      <main>
        <Hero />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-border bg-card p-5">
            <p className="font-body text-sm text-muted-foreground">
              Our services could not be loaded right now. Please try again, or reach us on WhatsApp or by phone.
            </p>
            <button
              type="button"
              onClick={() => {
                void router.invalidate();
                reset();
              }}
              className="mt-4 inline-flex h-11 items-center rounded-full bg-primary px-5 font-body text-sm font-semibold text-primary-foreground"
            >
              Try again
            </button>
          </div>
        </div>
      </main>
      <Footer />
      <MobileContactBar />
    </div>
  );
};

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(serviceCatalogueQuery),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: HomeError,
  notFoundComponent: () => null,
});
