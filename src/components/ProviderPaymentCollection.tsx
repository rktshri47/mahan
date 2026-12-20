import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { IndianRupee, CheckCircle2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Bill {
  balance_due: number;
  final_amount: number;
}

interface ProviderPaymentCollectionProps {
  bookingId: string;
  providerId: string;
  onPaymentComplete: () => void;
}

export function ProviderPaymentCollection({
  bookingId,
  providerId,
  onPaymentComplete,
}: ProviderPaymentCollectionProps) {
  const [bill, setBill] = useState<Bill | null>(null);
  const [paymentReceived, setPaymentReceived] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchBill();
  }, [bookingId]);

  const fetchBill = async () => {
    try {
      const { data, error } = await supabase
        .from("booking_bills")
        .select("balance_due, final_amount")
        .eq("booking_id", bookingId)
        .order("generated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setBill(data);
    } catch (error: any) {
      console.error("Error fetching bill:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!paymentReceived) {
      toast.error("Please confirm that you have received the payment");
      return;
    }

    setIsConfirming(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Call the database function to confirm payment and complete booking
      const { data, error } = await supabase.rpc("confirm_payment_and_complete_booking", {
        booking_id: bookingId,
        provider_user_id: user.id,
      });

      if (error) throw error;

      toast.success("Payment confirmed! Booking completed successfully.");
      onPaymentComplete();
    } catch (error: any) {
      console.error("Error confirming payment:", error);
      toast.error(error.message || "Failed to confirm payment");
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

  if (!bill) {
    return (
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          No bill has been generated yet. Please wait for admin to generate the final bill.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="p-6 border-primary/20">
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <IndianRupee className="h-6 w-6 text-primary" />
          <h3 className="text-lg font-semibold">Collect Payment & Complete Job</h3>
        </div>

        <div className="p-6 bg-primary/10 rounded-lg text-center">
          <p className="text-sm text-muted-foreground mb-2">Amount to Collect</p>
          <p className="text-4xl font-bold text-primary">₹{bill.balance_due.toFixed(2)}</p>
          {bill.balance_due < bill.final_amount && (
            <p className="text-sm text-muted-foreground mt-2">
              (Total bill: ₹{bill.final_amount.toFixed(2)})
            </p>
          )}
        </div>

        <Alert className="border-blue-500 bg-blue-50">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <p className="font-medium mb-2">Payment Collection Instructions:</p>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Collect the full balance amount from the customer</li>
              <li>Accepted methods: Cash, UPI, Card</li>
              <li>Provide a receipt if paying by cash</li>
              <li>Only confirm payment after receiving full amount</li>
            </ul>
          </AlertDescription>
        </Alert>

        <div className="flex items-start space-x-2 p-4 border rounded-lg">
          <Checkbox
            id="payment-received"
            checked={paymentReceived}
            onCheckedChange={(checked) => setPaymentReceived(checked as boolean)}
          />
          <div className="flex-1">
            <label
              htmlFor="payment-received"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              I confirm that I have received the full payment of ₹{bill.balance_due.toFixed(2)} from the customer
            </label>
          </div>
        </div>

        <Button
          onClick={handleConfirmPayment}
          disabled={!paymentReceived || isConfirming}
          className="w-full"
          size="lg"
        >
          <CheckCircle2 className="mr-2 h-5 w-5" />
          {isConfirming ? "Confirming..." : "Confirm Payment & Complete Job"}
        </Button>
      </div>
    </Card>
  );
}
