import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { FileText, Download, Printer } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Bill {
  id: string;
  bill_number: string;
  base_amount: number;
  additional_charges: number | null;
  admin_discount: number | null;
  pro_member_discount: number | null;
  advance_paid: number | null;
  tax_amount: number | null;
  tax_percentage: number | null;
  final_amount: number;
  balance_due: number;
  additional_charges_description: string | null;
  bill_notes: string | null;
  generated_at: string;
}

interface BookingBillViewProps {
  bookingId: string;
  bookingReference: string;
  customerName: string;
  serviceType: string;
}

export function BookingBillView({
  bookingId,
  bookingReference,
  customerName,
  serviceType,
}: BookingBillViewProps) {
  const [bill, setBill] = useState<Bill | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchBill();
  }, [bookingId]);

  const fetchBill = async () => {
    try {
      const { data, error } = await supabase
        .from("booking_bills")
        .select("*")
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

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="space-y-4">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </Card>
    );
  }

  if (!bill) {
    return (
      <Card className="p-6">
        <div className="text-center text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>No bill generated yet</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-bold">Invoice</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Bill Number: <span className="font-mono font-medium">{bill.bill_number}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              Date: {new Date(bill.generated_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>

        {/* Customer & Booking Info */}
        <div className="grid grid-cols-2 gap-6 py-4 border-y">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Bill To:</p>
            <p className="font-medium">{customerName}</p>
            <p className="text-sm text-muted-foreground">{serviceType}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground mb-1">Booking Reference:</p>
            <p className="font-mono font-medium">{bookingReference}</p>
          </div>
        </div>

        {/* Bill Details */}
        <div className="space-y-3">
          <div className="flex justify-between">
            <span>Base Service Amount</span>
            <span>₹{bill.base_amount.toFixed(2)}</span>
          </div>

          {(bill.additional_charges ?? 0) > 0 && (
            <div className="flex justify-between text-orange-600">
              <div>
                <span>Additional Charges</span>
                {bill.additional_charges_description && (
                  <p className="text-xs text-muted-foreground">
                    {bill.additional_charges_description}
                  </p>
                )}
              </div>
              <span>+₹{(bill.additional_charges ?? 0).toFixed(2)}</span>
            </div>
          )}

          {(bill.admin_discount ?? 0) > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Admin Discount</span>
              <span>-₹{(bill.admin_discount ?? 0).toFixed(2)}</span>
            </div>
          )}

          {(bill.pro_member_discount ?? 0) > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Pro Member Discount</span>
              <span>-₹{(bill.pro_member_discount ?? 0).toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between pt-2 border-t">
            <span className="font-medium">Subtotal</span>
            <span className="font-medium">
              ₹{(bill.base_amount + (bill.additional_charges ?? 0) - (bill.admin_discount ?? 0) - (bill.pro_member_discount ?? 0)).toFixed(2)}
            </span>
          </div>

          <div className="flex justify-between">
            <span>Tax ({bill.tax_percentage}%)</span>
            <span>+₹{(bill.tax_amount ?? 0).toFixed(2)}</span>
          </div>

          <div className="flex justify-between pt-2 border-t font-bold text-lg">
            <span>Total Amount</span>
            <span>₹{bill.final_amount.toFixed(2)}</span>
          </div>

          {(bill.advance_paid ?? 0) > 0 && (
            <div className="flex justify-between text-blue-600">
              <span>Advance Paid</span>
              <span>-₹{(bill.advance_paid ?? 0).toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between pt-2 border-t font-bold text-xl text-primary">
            <span>Balance Due</span>
            <span>₹{bill.balance_due.toFixed(2)}</span>
          </div>
        </div>

        {/* Notes */}
        {bill.bill_notes && (
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium mb-1">Notes:</p>
            <p className="text-sm text-muted-foreground">{bill.bill_notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground pt-4 border-t">
          <p>Thank you for your business!</p>
          <p className="mt-1">For any queries, please contact our support team</p>
        </div>
      </div>
    </Card>
  );
}
