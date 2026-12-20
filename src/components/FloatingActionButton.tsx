import React from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Link } from "@/lib/router-compat";

export function FloatingActionButton() {
  return (
    <Link to="/book-service">
      <Button 
        size="lg"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-soft hover:shadow-accent bg-primary hover:bg-primary-dark transition-all duration-300 hover:scale-110"
      >
        <Plus className="w-6 h-6" />
        <span className="sr-only">Book Service</span>
      </Button>
    </Link>
  );
}