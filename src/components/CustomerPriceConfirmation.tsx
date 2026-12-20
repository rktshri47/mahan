import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle, FileText } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface PriceNegotiation {
  id: string;
  proposed_amount: number;
  discount_amount: number | null;
  additional_charges: number | null;
  additional_charges_description: string | null;
  admin_notes: string | null;
  customer_confirmed: boolean | null;
  customer_confirmed_at: string | null;
}

interface CustomerPriceConfirmationProps {
  bookingId: string;
  bookingCharge: number;
  isPro: boolean;
  onConfirmed: () => void;
}

export function CustomerPriceConfirmation({
  bookingId,
  bookingCharge,
  isPro,
  onConfirmed,
}: CustomerPriceConfirmationProps) {
  const [negotiation, setNegotiation] = useState<PriceNegotiation | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchNegotiation();
  }, [bookingId]);

  const fetchNegotiation = async () => {
    try {
      const { data, error } = await supabase
        .from("booking_price_negotiations")
        .select("*")
        .eq("booking_id", bookingId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setNegotiation(data);
    } catch (error: any) {
      console.error("Error fetching negotiation:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!negotiation) return;

    setIsConfirming(true);

    try {
      // Update negotiation as confirmed
      const { error: negotiationError } = await supabase
        .from("booking_price_negotiations")
        .update({
          customer_confirmed: true,
          customer_confirmed_at: new Date().toISOString(),
        })
        .eq("id", negotiation.id);

      if (negotiationError) throw negotiationError;

      // Update booking status
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({
          price_negotiation_completed: true,
          price_negotiation_completed_at: new Date().toISOString(),
          total_amount: negotiation.proposed_amount,
          status: "confirmed",
        })
        .eq("id", bookingId);

      if (bookingError) throw bookingError;

      toast.success("Price confirmed! Your booking is now confirmed.");
      onConfirmed();
    } catch (error: any) {
      console.error("Error confirming price:", error);
      toast.error(error.message || "Failed to confirm price");
    } finally {
      setIsConfirming(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-muted rounded-sm w-3/4" />
          <div className="h-4 bg-muted rounded-sm w-1/2" />
        </div>
      </Card>
    );
  }

  if (!negotiation) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Waiting for admin to finalize the service price. You'll be notified once the price is ready for confirmation.
        </AlertDescription>
      </Alert>
    );
  }

  if (negotiation.customer_confirmed) {
    return (
      <Alert className="border-green-500 bg-green-50">
        <CheckCircle2 className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800">
          Price confirmed on {new Date(negotiation.customer_confirmed_at!).toLocaleDateString()}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="p-6 border-primary/20 bg-primary/5">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Price Confirmation Required</h3>
      </div>

      <div className="space-y-4">
        {negotiation.admin_notes && (
          <Alert>
            <AlertDescription>{negotiation.admin_notes}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Service Charges:</span>
            <span className="font-medium">
              ₹{(negotiation.proposed_amount - (negotiation.additional_charges ?? 0) + (negotiation.discount_amount ?? 0)).toFixed(2)}
            </span>
          </div>

          {(negotiation.discount_amount ?? 0) > 0 && (
            <div className="flex justify-between items-center text-green-600">
              <span>Discount Applied:</span>
              <span className="font-medium">-₹{(negotiation.discount_amount ?? 0).toFixed(2)}</span>
            </div>
          )}

          {(negotiation.additional_charges ?? 0) > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between items-center text-orange-600">
                <span>Additional Charges:</span>
                <span className="font-medium">+₹{(negotiation.additional_charges ?? 0).toFixed(2)}</span>
              </div>
              {negotiation.additional_charges_description && (
                <p className="text-sm text-muted-foreground italic">
                  {negotiation.additional_charges_description}
                </p>
              )}
            </div>
          )}

          <div className="pt-3 border-t">
            <div className="flex justify-between items-center font-bold text-lg">
              <span>Total Service Amount:</span>
              <span>₹{negotiation.proposed_amount.toFixed(2)}</span>
            </div>
          </div>

          {!isPro && bookingCharge > 0 && (
            <div className="text-sm text-muted-foreground">
              <p>* Booking charge of ₹{bookingCharge} already paid</p>
            </div>
          )}

          <div className="p-3 bg-muted rounded-lg text-sm">
            <p className="font-medium mb-1">Payment Terms:</p>
            <p className="text-muted-foreground">
              This amount is the final service charge. Payment will be collected after service completion. 
              Admin may request an advance payment if needed.
            </p>
          </div>
        </div>

        <Button
          onClick={handleConfirm}
          disabled={isConfirming}
          className="w-full"
          size="lg"
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          {isConfirming ? "Confirming..." : "Confirm & Proceed with Booking"}
        </Button>
      </div>
    </Card>
  );
}
