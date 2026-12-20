import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileText, Send } from "lucide-react";

interface BillGenerationFormProps {
  bookingId: string;
  agreedAmount: number;
  advancePaid: number;
  adminDiscount: number;
  isPro: boolean;
  onBillGenerated: () => void;
}

export function BillGenerationForm({
  bookingId,
  agreedAmount,
  advancePaid,
  adminDiscount,
  isPro,
  onBillGenerated,
}: BillGenerationFormProps) {
  const [additionalCharges, setAdditionalCharges] = useState("0");
  const [additionalChargesDesc, setAdditionalChargesDesc] = useState("");
  const [taxPercentage, setTaxPercentage] = useState("18");
  const [billNotes, setBillNotes] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const calculateBill = () => {
    const base = agreedAmount;
    const additional = parseFloat(additionalCharges) || 0;
    const discount = adminDiscount;
    const proDiscount = isPro ? base * 0.1 : 0; // 10% discount for pro members
    const subtotal = base + additional - discount - proDiscount;
    const tax = (subtotal * (parseFloat(taxPercentage) || 0)) / 100;
    const total = subtotal + tax;
    const advance = advancePaid;
    const balance = total - advance;

    return {
      base,
      additional,
      discount,
      proDiscount,
      subtotal,
      tax,
      total,
      advance,
      balance,
    };
  };

  const handleGenerateBill = async () => {
    const bill = calculateBill();

    if (bill.total <= 0) {
      toast.error("Bill total must be greater than 0");
      return;
    }

    setIsGenerating(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Generate bill number
      const billNumber = `BILL-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      // Insert bill record
      const { error: billError } = await supabase
        .from("booking_bills")
        .insert({
          booking_id: bookingId,
          bill_number: billNumber,
          base_amount: bill.base,
          additional_charges: bill.additional,
          admin_discount: bill.discount,
          pro_member_discount: bill.proDiscount,
          advance_paid: bill.advance,
          tax_amount: bill.tax,
          tax_percentage: parseFloat(taxPercentage) || 0,
          final_amount: bill.total,
          balance_due: bill.balance,
          additional_charges_description: additionalChargesDesc || null,
          bill_notes: billNotes || null,
          generated_by: user.id,
        });

      if (billError) throw billError;

      // Update booking with bill info
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({
          total_amount: bill.total,
          final_amount_due: bill.balance,
          bill_generated_at: new Date().toISOString(),
        })
        .eq("id", bookingId);

      if (bookingError) throw bookingError;

      toast.success(`Bill ${billNumber} generated successfully!`);
      onBillGenerated();
    } catch (error: any) {
      console.error("Error generating bill:", error);
      toast.error(error.message || "Failed to generate bill");
    } finally {
      setIsGenerating(false);
    }
  };

  const bill = calculateBill();

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Generate Final Bill</h3>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="additional-charges">Additional Charges (₹)</Label>
            <Input
              id="additional-charges"
              type="number"
              step="0.01"
              value={additionalCharges}
              onChange={(e) => setAdditionalCharges(e.target.value)}
              placeholder="0.00"
            />
          </div>

          <div>
            <Label htmlFor="tax">Tax Rate (%)</Label>
            <Input
              id="tax"
              type="number"
              step="0.01"
              value={taxPercentage}
              onChange={(e) => setTaxPercentage(e.target.value)}
              placeholder="18"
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
              placeholder="Describe additional charges"
            />
          </div>
        )}

        <div>
          <Label htmlFor="bill-notes">Bill Notes</Label>
          <Textarea
            id="bill-notes"
            value={billNotes}
            onChange={(e) => setBillNotes(e.target.value)}
            placeholder="Add any notes for the bill"
            rows={2}
          />
        </div>

        <div className="p-4 bg-muted rounded-lg space-y-2">
          <div className="flex justify-between text-sm">
            <span>Base Service Amount:</span>
            <span>₹{bill.base.toFixed(2)}</span>
          </div>
          {bill.additional > 0 && (
            <div className="flex justify-between text-sm text-orange-600">
              <span>Additional Charges:</span>
              <span>+₹{bill.additional.toFixed(2)}</span>
            </div>
          )}
          {bill.discount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Admin Discount:</span>
              <span>-₹{bill.discount.toFixed(2)}</span>
            </div>
          )}
          {bill.proDiscount > 0 && (
            <div className="flex justify-between text-sm text-green-600">
              <span>Pro Member Discount (10%):</span>
              <span>-₹{bill.proDiscount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-medium pt-2 border-t">
            <span>Subtotal:</span>
            <span>₹{bill.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Tax ({taxPercentage}%):</span>
            <span>+₹{bill.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between font-bold text-lg pt-2 border-t">
            <span>Total Amount:</span>
            <span>₹{bill.total.toFixed(2)}</span>
          </div>
          {bill.advance > 0 && (
            <div className="flex justify-between text-sm text-blue-600">
              <span>Advance Paid:</span>
              <span>-₹{bill.advance.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-lg pt-2 border-t text-primary">
            <span>Balance Due:</span>
            <span>₹{bill.balance.toFixed(2)}</span>
          </div>
        </div>

        <Button
          onClick={handleGenerateBill}
          disabled={isGenerating}
          className="w-full"
        >
          <Send className="mr-2 h-4 w-4" />
          {isGenerating ? "Generating..." : "Generate Final Bill"}
        </Button>
      </div>
    </Card>
  );
}
