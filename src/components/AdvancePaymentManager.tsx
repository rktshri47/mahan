import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { IndianRupee, Send, CheckCircle2 } from "lucide-react";

interface AdvancePayment {
  id: string;
  amount: number;
  payment_status: string;
  requested_at: string;
  paid_at: string | null;
}

interface AdvancePaymentManagerProps {
  bookingId: string;
  agreedAmount: number;
  onAdvanceRequested: () => void;
}

export function AdvancePaymentManager({
  bookingId,
  agreedAmount,
  onAdvanceRequested,
}: AdvancePaymentManagerProps) {
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [isRequesting, setIsRequesting] = useState(false);
  const [existingAdvance, setExistingAdvance] = useState<AdvancePayment | null>(null);

  useEffect(() => {
    fetchExistingAdvance();
  }, [bookingId]);

  const fetchExistingAdvance = async () => {
    try {
      const { data, error } = await supabase
        .from("booking_advance_payments")
        .select("*")
        .eq("booking_id", bookingId)
        .order("requested_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      setExistingAdvance(data);
    } catch (error: any) {
      console.error("Error fetching advance:", error);
    }
  };

  const handleRequestAdvance = async () => {
    const amount = parseFloat(advanceAmount);

    if (!amount || amount <= 0) {
      toast.error("Please enter a valid advance amount");
      return;
    }

    if (amount > agreedAmount) {
      toast.error("Advance amount cannot exceed agreed amount");
      return;
    }

    setIsRequesting(true);

    try {
      // Insert advance payment request
      const { error: advanceError } = await supabase
        .from("booking_advance_payments")
        .insert({
          booking_id: bookingId,
          amount: amount,
          payment_status: "pending",
          payment_method: "online",
        });

      if (advanceError) throw advanceError;

      // Update booking
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({
          advance_amount: amount,
          status: "advance_pending",
        })
        .eq("id", bookingId);

      if (bookingError) throw bookingError;

      toast.success("Advance payment request sent to customer");
      onAdvanceRequested();
      fetchExistingAdvance();
    } catch (error: any) {
      console.error("Error requesting advance:", error);
      toast.error(error.message || "Failed to request advance payment");
    } finally {
      setIsRequesting(false);
    }
  };

  if (existingAdvance) {
    return (
      <Card className="p-4 border-blue-200 bg-blue-50">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Advance Payment Requested</p>
            <p className="text-sm text-muted-foreground">₹{existingAdvance.amount}</p>
          </div>
          {existingAdvance.payment_status === "completed" ? (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">Paid</span>
            </div>
          ) : (
            <span className="text-orange-600 font-medium">Pending</span>
          )}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <IndianRupee className="h-5 w-5 text-primary" />
        <h4 className="font-semibold">Request Advance Payment</h4>
      </div>

      <div className="space-y-3">
        <div>
          <Label htmlFor="advance-amount">Advance Amount (₹)</Label>
          <Input
            id="advance-amount"
            type="number"
            step="0.01"
            value={advanceAmount}
            onChange={(e) => setAdvanceAmount(e.target.value)}
            placeholder="Enter advance amount"
            max={agreedAmount}
          />
          <p className="text-xs text-muted-foreground mt-1">
            Max: ₹{agreedAmount} (Agreed amount)
          </p>
        </div>

        <Button
          onClick={handleRequestAdvance}
          disabled={isRequesting || !advanceAmount}
          className="w-full"
          size="sm"
        >
          <Send className="mr-2 h-4 w-4" />
          {isRequesting ? "Requesting..." : "Request Advance Payment"}
        </Button>
      </div>
    </Card>
  );
}
