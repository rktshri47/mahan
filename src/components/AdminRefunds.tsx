import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { formatRupees } from "@/lib/wallet";
import { REPEAT_CANCEL_WARNING } from "@/lib/refunds";

interface RefundRow {
  id: string;
  user_id: string;
  credit_amount: number;
  bank_amount: number;
  late: boolean;
  cancelled_by: string;
  reason: string | null;
  created_at: string;
  booking_reference: string;
  customer_name: string;
  customer_phone: string;
}

interface RescheduleRow {
  id: string;
  new_date: string;
  new_time: string;
  note: string | null;
  booking_reference: string;
  customer_name: string;
  booking_date: string;
  booking_time: string;
}

interface CustomerRow {
  customer_id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  credit_balance: number;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const formatDay = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Refund requests, reschedule requests and customer credit for the admin. */
export function AdminRefunds({ only }: { only?: "reschedules" }) {
  const reschedulesOnly = only === "reschedules";
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [cancelCounts, setCancelCounts] = useState<Record<string, number>>({});
  const [reschedules, setReschedules] = useState<RescheduleRow[]>([]);
  const [busy, setBusy] = useState(false);

  const [reviewing, setReviewing] = useState<{ refund: RefundRow; approve: boolean } | null>(null);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const [rejectingReschedule, setRejectingReschedule] = useState<RescheduleRow | null>(null);
  const [rescheduleNote, setRescheduleNote] = useState("");

  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<CustomerRow[] | null>(null);
  const [adjusting, setAdjusting] = useState<CustomerRow | null>(null);
  const [adjustType, setAdjustType] = useState<"admin_credit" | "admin_debit">("admin_credit");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  const load = useCallback(async () => {
    const [refundRes, rescheduleRes] = await Promise.all([
      supabase
        .from("booking_refunds")
        .select("id, user_id, credit_amount, bank_amount, late, cancelled_by, reason, created_at, bookings(booking_reference, customer_name, customer_phone)")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(50),
      supabase
        .from("booking_reschedule_requests")
        .select("id, new_date, new_time, note, bookings(booking_reference, customer_name, booking_date, booking_time)")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(50),
    ]);
    const refundRows = (refundRes.data ?? []).map(({ bookings, ...row }) => ({
      ...row,
      booking_reference: bookings?.booking_reference ?? "",
      customer_name: bookings?.customer_name ?? "Customer",
      customer_phone: bookings?.customer_phone ?? "",
    }));
    setRefunds(refundRows);
    setReschedules(
      (rescheduleRes.data ?? []).map(({ bookings, ...row }) => ({
        ...row,
        booking_reference: bookings?.booking_reference ?? "",
        customer_name: bookings?.customer_name ?? "Customer",
        booking_date: bookings?.booking_date ?? row.new_date,
        booking_time: bookings?.booking_time ?? "",
      })),
    );

    const userIds = [...new Set(refundRows.map((row) => row.user_id))];
    if (userIds.length === 0) {
      setCancelCounts({});
      return;
    }
    const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const { data: cancelled } = await supabase
      .from("bookings")
      .select("user_id")
      .in("user_id", userIds)
      .eq("cancelled_by", "customer")
      .gte("cancelled_at", since);
    const counts: Record<string, number> = {};
    for (const row of cancelled ?? []) counts[row.user_id] = (counts[row.user_id] ?? 0) + 1;
    setCancelCounts(counts);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submitRefund = async () => {
    if (!reviewing) return;
    const needsReference = reviewing.approve && reviewing.refund.bank_amount > 0;
    if (needsReference && reference.trim().length < 4) {
      toast.error("Enter the refund reference (UTR) number.");
      return;
    }
    if (!reviewing.approve && note.trim().length < 3) {
      toast.error("Please write a reason for rejecting.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_review_refund", {
      p_refund_id: reviewing.refund.id,
      p_approve: reviewing.approve,
      p_reference: reference.trim(),
      p_notes: note.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not update this refund.");
      return;
    }
    toast.success(reviewing.approve ? "Refund recorded." : "Refund rejected.");
    setReviewing(null);
    await load();
  };

  const reviewReschedule = async (request: RescheduleRow, approve: boolean, reason: string) => {
    if (!approve && reason.trim().length < 3) {
      toast.error("Please write a reason for rejecting.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_review_reschedule", {
      p_request_id: request.id,
      p_approve: approve,
      p_notes: reason.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not update this request.");
      return;
    }
    toast.success(approve ? "Booking moved to the new time." : "Reschedule request rejected.");
    setRejectingReschedule(null);
    await load();
  };

  const findCustomers = async () => {
    if (search.trim().length < 3) {
      toast.error("Type at least 3 letters or digits.");
      return;
    }
    const { data, error } = await supabase.rpc("admin_find_customers", { p_search: search.trim() });
    if (error) {
      toast.error(error.message || "Could not search customers.");
      return;
    }
    setCustomers(data ?? []);
  };

  const submitAdjust = async () => {
    if (!adjusting) return;
    const amount = Number(adjustAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an amount of more than zero.");
      return;
    }
    if (adjustReason.trim().length < 3) {
      toast.error("Please write a reason.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.rpc("admin_adjust_customer_credit", {
      p_user_id: adjusting.customer_id,
      p_amount: amount,
      p_entry_type: adjustType,
      p_notes: adjustReason.trim(),
    });
    setBusy(false);
    if (error) {
      toast.error(error.message || "Could not update the credit.");
      return;
    }
    toast.success("Customer credit updated.");
    setAdjusting(null);
    await findCustomers();
  };

  return (
    <>
      {!reschedulesOnly && <Card>
        <CardHeader>
          <CardTitle>Refund requests</CardTitle>
          <CardDescription>
            Cancelled bookings that were paid. Send bank refunds first, then mark them refunded with the reference number.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {refunds.length === 0 ? (
            <p className="text-sm text-muted-foreground">No refunds waiting.</p>
          ) : (
            <div className="divide-y">
              {refunds.map((refund) => {
                const cancels = cancelCounts[refund.user_id] ?? 0;
                return (
                  <div key={refund.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0 text-sm">
                      <p className="font-medium truncate">
                        {refund.customer_name} · {refund.booking_reference}
                      </p>
                      <p className="text-muted-foreground break-words">
                        {[
                          refund.bank_amount > 0 ? `${formatRupees(refund.bank_amount)} to bank` : null,
                          refund.credit_amount > 0 ? `${formatRupees(refund.credit_amount)} to Customer Credit` : null,
                        ].filter((part): part is string => part !== null).join(" · ")}
                        {refund.customer_phone ? ` · ${refund.customer_phone}` : ""}
                      </p>
                      <p className="text-muted-foreground break-words">
                        {refund.cancelled_by === "admin" ? "Cancelled by Mangal Hands" : refund.late ? "Late cancellation by customer" : "Cancelled by customer"}
                        {refund.reason ? `: ${refund.reason}` : ""} · {formatDate(refund.created_at)}
                      </p>
                      {cancels >= REPEAT_CANCEL_WARNING && (
                        <Badge className="mt-1 bg-status-cancelled-bg text-status-cancelled border-0">
                          {cancels} cancellations in 90 days
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button size="sm" onClick={() => { setReference(""); setNote(""); setReviewing({ refund, approve: true }); }}>
                        {refund.bank_amount > 0 ? "Mark refunded" : "Add credit"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setReference(""); setNote(""); setReviewing({ refund, approve: false }); }}>
                        Reject
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>}

      {(reschedulesOnly || reschedules.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Reschedule requests</CardTitle>
            <CardDescription>If the provider had already accepted, they must accept the new time again.</CardDescription>
          </CardHeader>
          <CardContent>
            {reschedules.length === 0 && <p className="text-sm text-muted-foreground">No requests waiting.</p>}
            <div className="divide-y">
              {reschedules.map((request) => (
                <div key={request.id} className="grid gap-3 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium truncate">{request.customer_name} · {request.booking_reference}</p>
                    <p className="text-muted-foreground break-words">
                      {formatDay(request.booking_date)}, {request.booking_time} → {formatDay(request.new_date)}, {request.new_time}
                    </p>
                    {request.note && <p className="text-muted-foreground break-words">{request.note}</p>}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" disabled={busy} onClick={() => void reviewReschedule(request, true, "")}>Approve</Button>
                    <Button size="sm" variant="outline" disabled={busy}
                      onClick={() => { setRescheduleNote(""); setRejectingReschedule(request); }}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {!reschedulesOnly && <Card>
        <CardHeader>
          <CardTitle>Customer credit</CardTitle>
          <CardDescription>Find a customer to see or adjust their Mangal Hands Credit.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"
            onSubmit={(e) => { e.preventDefault(); void findCustomers(); }}
          >
            <Input
              aria-label="Customer name, phone or email"
              placeholder="Name, phone or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Button type="submit" variant="outline">Search</Button>
          </form>
          {customers !== null && customers.length === 0 && (
            <p className="text-sm text-muted-foreground">No customer found.</p>
          )}
          {customers !== null && customers.length > 0 && (
            <div className="divide-y">
              {customers.map((customer) => (
                <div key={customer.customer_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{customer.full_name ?? "Unnamed customer"}</p>
                    <p className="text-muted-foreground truncate">
                      {customer.phone ?? customer.email ?? ""} · Credit {formatRupees(customer.credit_balance)}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" className="shrink-0"
                    onClick={() => { setAdjustType("admin_credit"); setAdjustAmount(""); setAdjustReason(""); setAdjusting(customer); }}>
                    Adjust
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>}

      <Dialog open={reviewing !== null} onOpenChange={(open) => { if (!open) setReviewing(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{reviewing?.approve ? "Complete refund" : "Reject refund"}</DialogTitle>
            <DialogDescription>
              {reviewing
                ? `${reviewing.refund.customer_name} · ${reviewing.refund.booking_reference} · ${formatRupees(reviewing.refund.bank_amount + reviewing.refund.credit_amount)}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {reviewing?.approve && reviewing.refund.bank_amount > 0 && (
              <div className="space-y-2">
                <Label htmlFor="refund-ref">Refund reference (UTR) number for {formatRupees(reviewing.refund.bank_amount)}</Label>
                <Input id="refund-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
            )}
            {reviewing?.approve && reviewing.refund.credit_amount > 0 && (
              <p className="text-sm text-muted-foreground">
                {formatRupees(reviewing.refund.credit_amount)} will be added to the customer's Mangal Hands Credit.
              </p>
            )}
            <div className="space-y-2">
              <Label htmlFor="refund-note">{reviewing?.approve ? "Note (optional)" : "Reason (shown to the customer)"}</Label>
              <Textarea id="refund-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(null)} disabled={busy}>Cancel</Button>
            <Button onClick={() => void submitRefund()} disabled={busy}>
              {busy ? "Saving..." : reviewing?.approve ? "Confirm refund" : "Reject refund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectingReschedule !== null} onOpenChange={(open) => { if (!open) setRejectingReschedule(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject reschedule request</DialogTitle>
            <DialogDescription>
              {rejectingReschedule ? `${rejectingReschedule.customer_name} · ${rejectingReschedule.booking_reference}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reschedule-reject-note">Reason</Label>
            <Textarea id="reschedule-reject-note" rows={2} value={rescheduleNote} onChange={(e) => setRescheduleNote(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectingReschedule(null)} disabled={busy}>Cancel</Button>
            <Button disabled={busy}
              onClick={() => { if (rejectingReschedule) void reviewReschedule(rejectingReschedule, false, rescheduleNote); }}>
              {busy ? "Saving..." : "Reject request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={adjusting !== null} onOpenChange={(open) => { if (!open) setAdjusting(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust customer credit</DialogTitle>
            <DialogDescription>
              {adjusting ? `${adjusting.full_name ?? "Customer"} · now ${formatRupees(adjusting.credit_balance)}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="credit-type">Action</Label>
              <Select value={adjustType} onValueChange={(value) => setAdjustType(value === "admin_debit" ? "admin_debit" : "admin_credit")}>
                <SelectTrigger id="credit-type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin_credit">Give credit</SelectItem>
                  <SelectItem value="admin_debit">Take back credit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="credit-amount">Amount (₹)</Label>
              <Input id="credit-amount" type="number" min={1} value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="credit-reason">Reason</Label>
              <Textarea id="credit-reason" rows={2} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjusting(null)} disabled={busy}>Cancel</Button>
            <Button onClick={() => void submitAdjust()} disabled={busy}>{busy ? "Saving..." : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
