import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Calculator, Send } from "lucide-react";

interface AdminPriceNegotiationPanelProps {
  bookingId: string;
  currentAmount?: number;
  serviceType: string;
  onNegotiationSent: () => void;
}

export function AdminPriceNegotiationPanel({
  bookingId,
  currentAmount,
  serviceType,
  onNegotiationSent,
}: AdminPriceNegotiationPanelProps) {
  const [proposedAmount, setProposedAmount] = useState(currentAmount?.toString() || "");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [additionalCharges, setAdditionalCharges] = useState("0");
  const [additionalChargesDesc, setAdditionalChargesDesc] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculateFinalAmount = () => {
    const proposed = parseFloat(proposedAmount) || 0;
    const discount = parseFloat(discountAmount) || 0;
    const additional = parseFloat(additionalCharges) || 0;
    return proposed - discount + additional;
  };

  const handleSubmitNegotiation = async () => {
    const finalAmount = calculateFinalAmount();
    
    if (finalAmount <= 0) {
      toast.error("Final amount must be greater than 0");
      return;
    }

    if (!proposedAmount) {
      toast.error("Please enter a proposed amount");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Insert negotiation record
      const { error: negotiationError } = await supabase
        .from("booking_price_negotiations")
        .insert({
          booking_id: bookingId,
          admin_user_id: user.id,
          proposed_amount: finalAmount,
          discount_amount: parseFloat(discountAmount) || 0,
          additional_charges: parseFloat(additionalCharges) || 0,
          additional_charges_description: additionalChargesDesc || null,
          admin_notes: adminNotes || null,
        });

      if (negotiationError) throw negotiationError;

      // Update booking with negotiated amount
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({
          agreed_amount: finalAmount,
          admin_price_notes: adminNotes || null,
          status: "price_negotiation",
        })
        .eq("id", bookingId);

      if (bookingError) throw bookingError;

      toast.success("Price negotiation sent to customer for confirmation");
      onNegotiationSent();
    } catch (error: any) {
      console.error("Error submitting negotiation:", error);
      toast.error(error.message || "Failed to submit negotiation");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="p-6 border-primary/20">
      <div className="flex items-center gap-2 mb-4">
        <Calculator className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Price Negotiation</h3>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="service-type">Service Type</Label>
          <Input id="service-type" value={serviceType} disabled />
        </div>

        <div>
          <Label htmlFor="proposed-amount">Base Amount (₹) *</Label>
          <Input
            id="proposed-amount"
            type="number"
            step="0.01"
            value={proposedAmount}
            onChange={(e) => setProposedAmount(e.target.value)}
            placeholder="Enter base service amount"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="discount">Discount (₹)</Label>
            <Input
              id="discount"
              type="number"
              step="0.01"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div>
            <Label htmlFor="additional">Additional Charges (₹)</Label>
            <Input
              id="additional"
              type="number"
              step="0.01"
              value={additionalCharges}
              onChange={(e) => setAdditionalCharges(e.target.value)}
              placeholder="0.00"
            />
          </div>
        </div>

        {parseFloat(additionalCharges) > 0 && (
          <div>
            <Label htmlFor="additional-desc">Additional Charges Description</Label>
            <Input
              id="additional-desc"
              value={additionalChargesDesc}
              onChange={(e) => setAdditionalChargesDesc(e.target.value)}
              placeholder="e.g., Extra materials, urgent service fee"
            />
          </div>
        )}

        <div>
          <Label htmlFor="admin-notes">Admin Notes (visible to customer)</Label>
          <Textarea
            id="admin-notes"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Add any notes or explanations for the customer"
            rows={3}
          />
        </div>

        <div className="p-4 bg-muted rounded-lg">
          <div className="flex justify-between items-center text-sm mb-2">
            <span>Base Amount:</span>
            <span>₹{parseFloat(proposedAmount) || 0}</span>
          </div>
          {parseFloat(discountAmount) > 0 && (
            <div className="flex justify-between items-center text-sm mb-2 text-green-600">
              <span>Discount:</span>
              <span>-₹{parseFloat(discountAmount)}</span>
            </div>
          )}
          {parseFloat(additionalCharges) > 0 && (
            <div className="flex justify-between items-center text-sm mb-2 text-orange-600">
              <span>Additional Charges:</span>
              <span>+₹{parseFloat(additionalCharges)}</span>
            </div>
          )}
          <div className="flex justify-between items-center font-bold text-lg pt-2 border-t">
            <span>Final Amount:</span>
            <span>₹{calculateFinalAmount().toFixed(2)}</span>
          </div>
        </div>

        <Button
          onClick={handleSubmitNegotiation}
          disabled={isSubmitting || !proposedAmount}
          className="w-full"
        >
          <Send className="mr-2 h-4 w-4" />
          {isSubmitting ? "Sending..." : "Send to Customer for Confirmation"}
        </Button>
      </div>
    </Card>
  );
}
