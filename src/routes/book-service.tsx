import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/ProtectedRoute";
import BookingWizard from "@/components/BookingWizard";
import { useNavigate } from "@/lib/router-compat";

const BookService = () => {
  const navigate = useNavigate();

  const handleBack = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      <BookingWizard onBack={handleBack} />
    </div>
  );
};

export const Route = createFileRoute("/book-service")({
  head: () => ({
    meta: [
      { title: "Book a service | Mangal Hands" },
      { name: "description", content: "Choose a service, time and address to book a verified Mangal Hands professional." },
      { property: "og:title", content: "Book a service | Mangal Hands" },
      { property: "og:description", content: "Choose a service, time and address to book a verified Mangal Hands professional." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <ProtectedRoute>
      <BookService />
    </ProtectedRoute>
  ),
});
