import { useState, useEffect } from "react";
import { toast } from "@/hooks/use-toast";

interface DraftBooking {
  currentStep: number;
  selectedService: string;
  selectedSubService: string;
  addressBookingData: any;
  timestamp: number;
  expiresAt: number;
}

const DRAFT_KEY = "booking_draft";
const DRAFT_EXPIRY_HOURS = 24;

export function useDraftBooking() {
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    checkForDraft();
  }, []);

  const checkForDraft = () => {
    try {
      const stored = localStorage.getItem(DRAFT_KEY);
      if (stored) {
        const draft: DraftBooking = JSON.parse(stored);
        const now = Date.now();
        
        if (now < draft.expiresAt) {
          setHasDraft(true);
        } else {
          clearDraft();
        }
      }
    } catch (error) {
      console.error("Error checking draft:", error);
    }
  };

  const saveDraft = (data: Partial<DraftBooking>) => {
    try {
      const now = Date.now();
      const draft: DraftBooking = {
        ...data,
        timestamp: now,
        expiresAt: now + (DRAFT_EXPIRY_HOURS * 60 * 60 * 1000),
      } as DraftBooking;

      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (error) {
      console.error("Error saving draft:", error);
    }
  };

  const loadDraft = (): DraftBooking | null => {
    try {
      const stored = localStorage.getItem(DRAFT_KEY);
      if (stored) {
        const draft: DraftBooking = JSON.parse(stored);
        const now = Date.now();
        
        if (now < draft.expiresAt) {
          return draft;
        } else {
          clearDraft();
        }
      }
    } catch (error) {
      console.error("Error loading draft:", error);
    }
    return null;
  };

  const clearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
      setHasDraft(false);
    } catch (error) {
      console.error("Error clearing draft:", error);
    }
  };

  const promptResume = (onResume: () => void, onDiscard: () => void) => {
    // Return the handlers for the component to use
    return {
      hasDraft,
      resume: () => {
        onResume();
        toast({ title: "Booking resumed" });
      },
      discard: () => {
        clearDraft();
        onDiscard();
        toast({ title: "Draft discarded" });
      }
    };
  };

  return {
    hasDraft,
    saveDraft,
    loadDraft,
    clearDraft,
    promptResume,
  };
}
