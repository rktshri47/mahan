ALTER TABLE public.bookings
  ADD COLUMN cancelled_at timestamptz,
  ADD COLUMN cancelled_by text CHECK (cancelled_by IN ('customer', 'admin')),
  ADD COLUMN cancel_reason text;

ALTER TABLE public.payments
  ADD COLUMN purpose text NOT NULL DEFAULT 'booking' CHECK (purpose IN ('booking', 'advance'));

-- Customer credit wallet
CREATE TABLE public.customer_wallets (
  user_id uuid PRIMARY KEY,
  balance numeric NOT NULL DEFAULT 0 CHECK (balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.customer_wallets TO authenticated;
GRANT ALL ON public.customer_wallets TO service_role;
ALTER TABLE public.customer_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY customer_wallets_select ON public.customer_wallets FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE TABLE public.customer_wallet_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  entry_type text NOT NULL CHECK (entry_type IN ('refund_credit', 'booking_payment', 'admin_credit', 'admin_debit')),
  amount numeric NOT NULL CHECK (amount <> 0),
  balance_before numeric NOT NULL,
  balance_after numeric NOT NULL,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  reference text,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customer_wallet_ledger_user_idx ON public.customer_wallet_ledger (user_id, created_at DESC);
CREATE INDEX customer_wallet_ledger_booking_idx ON public.customer_wallet_ledger (booking_id);
GRANT SELECT ON public.customer_wallet_ledger TO authenticated;
GRANT ALL ON public.customer_wallet_ledger TO service_role;
ALTER TABLE public.customer_wallet_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY customer_wallet_ledger_select ON public.customer_wallet_ledger FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

-- Refunds
CREATE TABLE public.booking_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  credit_amount numeric NOT NULL DEFAULT 0 CHECK (credit_amount >= 0),
  bank_amount numeric NOT NULL DEFAULT 0 CHECK (bank_amount >= 0),
  late boolean NOT NULL DEFAULT false,
  cancelled_by text NOT NULL CHECK (cancelled_by IN ('customer', 'admin')),
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'refunded', 'rejected')),
  reference text,
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX booking_refunds_user_idx ON public.booking_refunds (user_id, created_at DESC);
CREATE INDEX booking_refunds_status_idx ON public.booking_refunds (status, created_at);
CREATE UNIQUE INDEX booking_refunds_reference_key ON public.booking_refunds (lower(reference)) WHERE status = 'refunded' AND reference IS NOT NULL;
GRANT SELECT ON public.booking_refunds TO authenticated;
GRANT ALL ON public.booking_refunds TO service_role;
ALTER TABLE public.booking_refunds ENABLE ROW LEVEL SECURITY;
CREATE POLICY booking_refunds_select ON public.booking_refunds FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

-- Reschedule requests
CREATE TABLE public.booking_reschedule_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  new_date date NOT NULL,
  new_time text NOT NULL,
  note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX booking_reschedule_one_pending ON public.booking_reschedule_requests (booking_id) WHERE status = 'pending';
CREATE INDEX booking_reschedule_booking_idx ON public.booking_reschedule_requests (booking_id, created_at DESC);
CREATE INDEX booking_reschedule_user_idx ON public.booking_reschedule_requests (user_id);
CREATE INDEX booking_reschedule_status_idx ON public.booking_reschedule_requests (status, created_at);
GRANT SELECT ON public.booking_reschedule_requests TO authenticated;
GRANT ALL ON public.booking_reschedule_requests TO service_role;
ALTER TABLE public.booking_reschedule_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY booking_reschedule_select ON public.booking_reschedule_requests FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

-- When the booking starts, in Indian time
CREATE FUNCTION public.booking_start_at(p_date date, p_time text)
RETURNS timestamptz LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT ((p_date + COALESCE((public.booking_slot_times(p_time))[1], time '00:00'))::timestamp AT TIME ZONE 'Asia/Kolkata');
$$;

-- Internal: one customer credit entry
CREATE FUNCTION public.customer_wallet_post_entry(p_user_id uuid, p_entry_type text, p_amount numeric, p_booking_id uuid, p_reference text, p_notes text, p_created_by uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_before numeric;
  v_after numeric;
  v_id uuid;
BEGIN
  IF p_amount IS NULL OR p_amount = 0 THEN RAISE EXCEPTION 'Amount must not be zero'; END IF;
  INSERT INTO customer_wallets (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT balance INTO v_before FROM customer_wallets WHERE user_id = p_user_id FOR UPDATE;
  v_after := v_before + p_amount;
  IF v_after < 0 THEN RAISE EXCEPTION 'Not enough credit'; END IF;
  INSERT INTO customer_wallet_ledger (user_id, entry_type, amount, balance_before, balance_after, booking_id, reference, notes, created_by)
  VALUES (p_user_id, p_entry_type, p_amount, v_before, v_after, p_booking_id, p_reference, p_notes, p_created_by)
  RETURNING id INTO v_id;
  UPDATE customer_wallets SET balance = v_after, updated_at = now() WHERE user_id = p_user_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.customer_wallet_post_entry(uuid, text, numeric, uuid, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.customer_wallet_post_entry(uuid, text, numeric, uuid, text, text, uuid) TO service_role;

-- Internal: open the single refund record of a cancelled booking
CREATE FUNCTION public.booking_open_refund(p_booking_id uuid, p_user_id uuid, p_to_credit boolean, p_late boolean, p_by text, p_reason text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_credit numeric;
  v_bank numeric;
  v_id uuid;
BEGIN
  SELECT COALESCE(sum(amount) FILTER (WHERE payment_method = 'wallet_credit'), 0),
         COALESCE(sum(amount) FILTER (WHERE payment_method <> 'wallet_credit'), 0)
  INTO v_credit, v_bank
  FROM payments
  WHERE booking_id = p_booking_id AND payment_status = 'completed' AND payment_method <> 'cash_on_delivery';
  IF v_credit + v_bank <= 0 THEN RETURN NULL; END IF;
  IF coalesce(p_late, false) OR coalesce(p_to_credit, false) THEN
    v_credit := v_credit + v_bank;
    v_bank := 0;
  END IF;
  INSERT INTO booking_refunds (booking_id, user_id, credit_amount, bank_amount, late, cancelled_by, reason)
  VALUES (p_booking_id, p_user_id, v_credit, v_bank, coalesce(p_late, false), p_by, NULLIF(btrim(coalesce(p_reason, '')), ''))
  RETURNING id INTO v_id;
  UPDATE payments SET payment_status = 'refund_pending', updated_at = now()
  WHERE booking_id = p_booking_id AND payment_status = 'completed' AND payment_method <> 'cash_on_delivery';
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.booking_open_refund(uuid, uuid, boolean, boolean, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.booking_open_refund(uuid, uuid, boolean, boolean, text, text) TO service_role;

-- Any other way a booking gets cancelled still opens its refund
CREATE FUNCTION public.booking_cancel_refund_fallback()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status NOT IN ('cancelled', 'completed') THEN
    NEW.cancelled_at := COALESCE(NEW.cancelled_at, now());
    NEW.cancelled_by := COALESCE(NEW.cancelled_by, 'admin');
    IF NOT EXISTS (SELECT 1 FROM booking_refunds r WHERE r.booking_id = NEW.id)
       AND booking_open_refund(NEW.id, NEW.user_id, false, false, NEW.cancelled_by, NEW.cancel_reason) IS NOT NULL THEN
      NEW.payment_status := 'refund_pending';
    END IF;
    UPDATE booking_reschedule_requests SET status = 'cancelled', reviewed_at = now()
    WHERE booking_id = NEW.id AND status = 'pending';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.booking_cancel_refund_fallback() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER booking_cancel_refund_fallback BEFORE UPDATE OF status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.booking_cancel_refund_fallback();

-- Customers and providers can no longer cancel or move a booking directly
CREATE OR REPLACE FUNCTION public.guard_booking_commission_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_is_provider boolean;
  v_reason text;
BEGIN
  IF current_user NOT IN ('authenticated', 'anon')
     OR public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.commission_amount := NULL;
    NEW.commission_status := 'pending';
    NEW.commission_deducted_at := NULL;
    NEW.cancelled_at := NULL;
    NEW.cancelled_by := NULL;
    NEW.cancel_reason := NULL;
    RETURN NEW;
  END IF;

  IF NEW.commission_amount IS DISTINCT FROM OLD.commission_amount
     OR NEW.commission_status IS DISTINCT FROM OLD.commission_status
     OR NEW.commission_deducted_at IS DISTINCT FROM OLD.commission_deducted_at
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.booking_reference IS DISTINCT FROM OLD.booking_reference
     OR NEW.provider_id IS DISTINCT FROM OLD.provider_id
     OR NEW.assigned_at IS DISTINCT FROM OLD.assigned_at
     OR NEW.assigned_by IS DISTINCT FROM OLD.assigned_by
     OR NEW.total_amount IS DISTINCT FROM OLD.total_amount
     OR NEW.agreed_amount IS DISTINCT FROM OLD.agreed_amount
     OR NEW.advance_amount IS DISTINCT FROM OLD.advance_amount
     OR NEW.advance_paid_at IS DISTINCT FROM OLD.advance_paid_at
     OR NEW.final_amount_due IS DISTINCT FROM OLD.final_amount_due
     OR NEW.admin_discount_amount IS DISTINCT FROM OLD.admin_discount_amount
     OR NEW.admin_price_notes IS DISTINCT FROM OLD.admin_price_notes
     OR NEW.booking_charge IS DISTINCT FROM OLD.booking_charge
     OR NEW.payment_status IS DISTINCT FROM OLD.payment_status
     OR NEW.payment_method IS DISTINCT FROM OLD.payment_method
     OR NEW.payment_confirmed_at IS DISTINCT FROM OLD.payment_confirmed_at
     OR NEW.payment_confirmed_by IS DISTINCT FROM OLD.payment_confirmed_by
     OR NEW.completed_at IS DISTINCT FROM OLD.completed_at
     OR NEW.bill_generated_at IS DISTINCT FROM OLD.bill_generated_at
     OR NEW.is_pro_member IS DISTINCT FROM OLD.is_pro_member
     OR NEW.booking_date IS DISTINCT FROM OLD.booking_date
     OR NEW.booking_time IS DISTINCT FROM OLD.booking_time
     OR NEW.cancelled_at IS DISTINCT FROM OLD.cancelled_at
     OR NEW.cancelled_by IS DISTINCT FROM OLD.cancelled_by
     OR NEW.cancel_reason IS DISTINCT FROM OLD.cancel_reason THEN
    RAISE EXCEPTION 'This booking detail can only be changed by the admin';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    v_is_provider := OLD.provider_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.service_providers sp
      WHERE sp.id = OLD.provider_id AND sp.user_id = auth.uid());

    IF v_is_provider AND OLD.status = 'assigned' AND NEW.status = 'accepted' THEN
      v_reason := public.wallet_accept_block_reason(OLD.provider_id);
      IF v_reason IS NOT NULL THEN
        RAISE EXCEPTION '%', v_reason;
      END IF;
    ELSIF v_is_provider AND OLD.status = 'accepted' AND NEW.status = 'in_progress' THEN
      NULL;
    ELSE
      RAISE EXCEPTION 'This status change is not allowed';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- Customer: cancel a booking before work starts
CREATE FUNCTION public.customer_cancel_booking(p_booking_id uuid, p_reason text, p_to_credit boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_b bookings%ROWTYPE;
  v_late boolean;
  v_refund uuid;
  v_r booking_refunds%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF length(btrim(coalesce(p_reason, ''))) < 3 THEN RAISE EXCEPTION 'Please tell us why you are cancelling'; END IF;
  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF v_b.status NOT IN ('submitted', 'assigned', 'accepted') THEN
    RAISE EXCEPTION 'This booking can no longer be cancelled here. Please contact us.';
  END IF;

  v_late := v_b.status = 'accepted'
            AND booking_start_at(v_b.booking_date, v_b.booking_time) < now() + interval '24 hours';
  v_refund := booking_open_refund(v_b.id, v_b.user_id, coalesce(p_to_credit, false), v_late, 'customer', p_reason);

  UPDATE bookings
  SET status = 'cancelled', cancelled_at = now(), cancelled_by = 'customer', cancel_reason = btrim(p_reason),
      payment_status = CASE WHEN v_refund IS NOT NULL THEN 'refund_pending' ELSE payment_status END,
      updated_at = now()
  WHERE id = v_b.id;

  INSERT INTO booking_status_history (booking_id, status, changed_by, notes)
  VALUES (v_b.id, 'cancelled', auth.uid(), 'Cancelled by customer: ' || btrim(p_reason));

  IF v_refund IS NULL THEN
    RETURN jsonb_build_object('late', v_late, 'credit_amount', 0, 'bank_amount', 0);
  END IF;
  SELECT * INTO v_r FROM booking_refunds WHERE id = v_refund;
  RETURN jsonb_build_object('late', v_late, 'credit_amount', v_r.credit_amount, 'bank_amount', v_r.bank_amount);
END $$;
REVOKE ALL ON FUNCTION public.customer_cancel_booking(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_cancel_booking(uuid, text, boolean) TO authenticated, service_role;

-- Admin: cancel a booking from our side (always a full refund)
CREATE FUNCTION public.admin_cancel_booking(p_booking_id uuid, p_reason text, p_to_credit boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_b bookings%ROWTYPE;
  v_refund uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF length(btrim(coalesce(p_reason, ''))) < 3 THEN RAISE EXCEPTION 'Give a reason for cancelling'; END IF;
  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF v_b.status IN ('completed', 'cancelled') THEN RAISE EXCEPTION 'This booking is already closed'; END IF;

  v_refund := booking_open_refund(v_b.id, v_b.user_id, coalesce(p_to_credit, false), false, 'admin', p_reason);
  UPDATE bookings
  SET status = 'cancelled', cancelled_at = now(), cancelled_by = 'admin', cancel_reason = btrim(p_reason),
      payment_status = CASE WHEN v_refund IS NOT NULL THEN 'refund_pending' ELSE payment_status END,
      updated_at = now()
  WHERE id = v_b.id;
  INSERT INTO booking_status_history (booking_id, status, changed_by, notes)
  VALUES (v_b.id, 'cancelled', auth.uid(), 'Cancelled by Mangal Hands: ' || btrim(p_reason));
  RETURN TRUE;
END $$;
REVOKE ALL ON FUNCTION public.admin_cancel_booking(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_cancel_booking(uuid, text, boolean) TO authenticated, service_role;

-- Admin: close a refund
CREATE FUNCTION public.admin_review_refund(p_refund_id uuid, p_approve boolean, p_reference text DEFAULT NULL, p_notes text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_r booking_refunds%ROWTYPE;
  v_ref text := NULLIF(btrim(coalesce(p_reference, '')), '');
  v_notes text := NULLIF(btrim(coalesce(p_notes, '')), '');
  v_booking_ref text;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO v_r FROM booking_refunds WHERE id = p_refund_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Refund not found'; END IF;
  IF v_r.status <> 'pending' THEN RAISE EXCEPTION 'This refund has already been closed'; END IF;
  SELECT booking_reference INTO v_booking_ref FROM bookings WHERE id = v_r.booking_id;

  IF coalesce(p_approve, false) THEN
    IF v_r.bank_amount > 0 THEN
      IF v_ref IS NULL OR length(v_ref) < 4 THEN RAISE EXCEPTION 'Enter the refund reference (UTR) number'; END IF;
      IF EXISTS (SELECT 1 FROM booking_refunds WHERE status = 'refunded' AND lower(reference) = lower(v_ref)) THEN
        RAISE EXCEPTION 'This reference number is already used for another refund';
      END IF;
    ELSE
      v_ref := NULL;
    END IF;
    IF v_r.credit_amount > 0 THEN
      PERFORM customer_wallet_post_entry(v_r.user_id, 'refund_credit', v_r.credit_amount, v_r.booking_id, v_booking_ref,
                                         'Refund for cancelled booking ' || v_booking_ref, auth.uid());
    END IF;
  ELSIF v_notes IS NULL OR length(v_notes) < 3 THEN
    RAISE EXCEPTION 'Give a reason for rejecting the refund';
  END IF;

  UPDATE booking_refunds
  SET status = CASE WHEN coalesce(p_approve, false) THEN 'refunded' ELSE 'rejected' END,
      reference = CASE WHEN coalesce(p_approve, false) THEN v_ref END,
      admin_notes = v_notes, reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
  WHERE id = v_r.id;
  UPDATE payments
  SET payment_status = CASE WHEN coalesce(p_approve, false) THEN 'refunded' ELSE 'refund_rejected' END, updated_at = now()
  WHERE booking_id = v_r.booking_id AND payment_status = 'refund_pending';
  UPDATE bookings
  SET payment_status = CASE WHEN coalesce(p_approve, false) THEN 'refunded' ELSE 'refund_rejected' END, updated_at = now()
  WHERE id = v_r.booking_id;
  RETURN TRUE;
END $$;
REVOKE ALL ON FUNCTION public.admin_review_refund(uuid, boolean, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_refund(uuid, boolean, text, text) TO authenticated, service_role;

-- Admin: set the advance asked for one booking (0 removes it)
CREATE FUNCTION public.admin_set_booking_advance(p_booking_id uuid, p_amount numeric)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_b bookings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_amount IS NULL OR p_amount < 0 THEN RAISE EXCEPTION 'Advance must be zero or more'; END IF;
  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF v_b.status IN ('completed', 'cancelled') THEN RAISE EXCEPTION 'This booking is already closed'; END IF;
  IF EXISTS (SELECT 1 FROM payments p WHERE p.booking_id = v_b.id AND p.payment_status = 'completed'
               AND p.payment_method <> 'cash_on_delivery') THEN
    RAISE EXCEPTION 'The customer has already paid for this booking';
  END IF;
  IF p_amount > 0 AND (COALESCE(v_b.total_amount, 0) <= 0 OR p_amount >= v_b.total_amount) THEN
    RAISE EXCEPTION 'Set the job amount first; the advance must be less than it';
  END IF;
  UPDATE bookings SET advance_amount = NULLIF(p_amount, 0), updated_at = now() WHERE id = v_b.id;
  RETURN TRUE;
END $$;
REVOKE ALL ON FUNCTION public.admin_set_booking_advance(uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_booking_advance(uuid, numeric) TO authenticated, service_role;

-- Customer: pay the advance or the amount still due, with credit and/or online
DROP FUNCTION public.customer_pay_booking_demo(uuid);
CREATE FUNCTION public.customer_pay_booking(p_booking_id uuid, p_kind text, p_use_credit boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_b bookings%ROWTYPE;
  v_paid numeric;
  v_due numeric;
  v_credit numeric := 0;
  v_online numeric;
  v_balance numeric;
  v_txn text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_kind NOT IN ('booking', 'advance') THEN RAISE EXCEPTION 'Unknown payment'; END IF;
  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF v_b.status IN ('completed', 'cancelled') THEN RAISE EXCEPTION 'This booking can no longer be paid online'; END IF;
  IF COALESCE(v_b.total_amount, 0) <= 0 THEN RAISE EXCEPTION 'The amount for this booking has not been set yet'; END IF;

  SELECT COALESCE(sum(p.amount), 0) INTO v_paid FROM payments p
  WHERE p.booking_id = v_b.id AND p.payment_status = 'completed' AND p.payment_method <> 'cash_on_delivery';

  IF p_kind = 'advance' THEN
    IF COALESCE(v_b.advance_amount, 0) <= 0 THEN RAISE EXCEPTION 'No advance has been asked for this booking'; END IF;
    IF v_paid > 0 THEN RAISE EXCEPTION 'The advance is already paid'; END IF;
    v_due := LEAST(v_b.advance_amount, v_b.total_amount);
  ELSE
    v_due := v_b.total_amount - v_paid;
    IF v_due <= 0 THEN RAISE EXCEPTION 'This booking is already paid'; END IF;
  END IF;

  IF coalesce(p_use_credit, false) THEN
    SELECT balance INTO v_balance FROM customer_wallets WHERE user_id = auth.uid() FOR UPDATE;
    v_credit := LEAST(COALESCE(v_balance, 0), v_due);
  END IF;
  v_online := v_due - v_credit;
  IF v_online > 0 AND NOT is_demo_payment_enabled() THEN
    RAISE EXCEPTION 'Online payment is not available yet';
  END IF;

  IF v_credit > 0 THEN
    PERFORM customer_wallet_post_entry(auth.uid(), 'booking_payment', -v_credit, v_b.id, v_b.booking_reference,
                                       'Paid for booking ' || v_b.booking_reference, auth.uid());
    INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id, paid_at, purpose)
    VALUES (v_b.id, v_credit, 'wallet_credit', 'completed',
            'CREDIT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)), now(), p_kind);
  END IF;
  IF v_online > 0 THEN
    v_txn := 'DEMO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
    INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id, paid_at, purpose)
    VALUES (v_b.id, v_online, 'demo_online', 'completed', v_txn, now(), p_kind);
  END IF;

  IF v_paid + v_due >= v_b.total_amount THEN
    UPDATE bookings SET payment_method = 'online', payment_status = 'completed', updated_at = now() WHERE id = v_b.id;
  ELSE
    UPDATE bookings SET advance_paid_at = now(), updated_at = now() WHERE id = v_b.id;
  END IF;
  RETURN jsonb_build_object('credit_used', v_credit, 'online_paid', v_online);
END $$;
REVOKE ALL ON FUNCTION public.customer_pay_booking(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_pay_booking(uuid, text, boolean) TO authenticated, service_role;

-- Customer: ask for a new date and time
CREATE FUNCTION public.customer_request_reschedule(p_booking_id uuid, p_date date, p_time text, p_note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_b bookings%ROWTYPE;
  v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking not found'; END IF;
  IF v_b.status NOT IN ('submitted', 'assigned', 'accepted') THEN
    RAISE EXCEPTION 'This booking can no longer be rescheduled';
  END IF;
  IF p_date IS NULL OR booking_slot_times(p_time) IS NULL OR booking_start_at(p_date, p_time) <= now() THEN
    RAISE EXCEPTION 'Choose a future date and time';
  END IF;
  IF p_date = v_b.booking_date AND p_time = v_b.booking_time THEN
    RAISE EXCEPTION 'Choose a different date or time';
  END IF;
  IF EXISTS (SELECT 1 FROM booking_reschedule_requests WHERE booking_id = v_b.id AND status = 'pending') THEN
    RAISE EXCEPTION 'A reschedule request is already waiting for this booking';
  END IF;
  INSERT INTO booking_reschedule_requests (booking_id, user_id, new_date, new_time, note)
  VALUES (v_b.id, auth.uid(), p_date, p_time, NULLIF(btrim(coalesce(p_note, '')), ''))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.customer_request_reschedule(uuid, date, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_request_reschedule(uuid, date, text, text) TO authenticated, service_role;

-- Admin: approve or reject a reschedule request
CREATE FUNCTION public.admin_review_reschedule(p_request_id uuid, p_approve boolean, p_notes text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_q booking_reschedule_requests%ROWTYPE;
  v_b bookings%ROWTYPE;
  v_notes text := NULLIF(btrim(coalesce(p_notes, '')), '');
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO v_q FROM booking_reschedule_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not found'; END IF;
  IF v_q.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been closed'; END IF;

  IF coalesce(p_approve, false) THEN
    SELECT * INTO v_b FROM bookings WHERE id = v_q.booking_id FOR UPDATE;
    IF v_b.status NOT IN ('submitted', 'assigned', 'accepted') THEN
      RAISE EXCEPTION 'This booking can no longer be rescheduled';
    END IF;
    UPDATE bookings
    SET booking_date = v_q.new_date, booking_time = v_q.new_time,
        status = CASE WHEN status = 'accepted' THEN 'assigned' ELSE status END, updated_at = now()
    WHERE id = v_b.id;
    INSERT INTO booking_status_history (booking_id, status, changed_by, notes)
    VALUES (v_b.id, CASE WHEN v_b.status = 'accepted' THEN 'assigned' ELSE v_b.status END, auth.uid(),
            'Rescheduled to ' || to_char(v_q.new_date, 'DD Mon YYYY') || ', ' || v_q.new_time
              || CASE WHEN v_b.status = 'accepted' THEN '. The provider must accept the new time.' ELSE '' END);
  ELSIF v_notes IS NULL OR length(v_notes) < 3 THEN
    RAISE EXCEPTION 'Give a reason for rejecting the request';
  END IF;

  UPDATE booking_reschedule_requests
  SET status = CASE WHEN coalesce(p_approve, false) THEN 'approved' ELSE 'rejected' END,
      admin_notes = v_notes, reviewed_by = auth.uid(), reviewed_at = now()
  WHERE id = v_q.id;
  RETURN TRUE;
END $$;
REVOKE ALL ON FUNCTION public.admin_review_reschedule(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_reschedule(uuid, boolean, text) TO authenticated, service_role;

-- Admin: give or take back customer credit
CREATE FUNCTION public.admin_adjust_customer_credit(p_user_id uuid, p_amount numeric, p_entry_type text, p_notes text)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_balance numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Amount must be greater than zero'; END IF;
  IF p_entry_type NOT IN ('admin_credit', 'admin_debit') THEN RAISE EXCEPTION 'Unknown adjustment type'; END IF;
  IF length(btrim(coalesce(p_notes, ''))) < 3 THEN RAISE EXCEPTION 'A reason is required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = p_user_id) THEN RAISE EXCEPTION 'Customer not found'; END IF;
  PERFORM customer_wallet_post_entry(p_user_id, p_entry_type,
    CASE WHEN p_entry_type = 'admin_credit' THEN p_amount ELSE -p_amount END, NULL, NULL, btrim(p_notes), auth.uid());
  SELECT balance INTO v_balance FROM customer_wallets WHERE user_id = p_user_id;
  RETURN v_balance;
END $$;
REVOKE ALL ON FUNCTION public.admin_adjust_customer_credit(uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_customer_credit(uuid, numeric, text, text) TO authenticated, service_role;

-- Admin: find a customer by name, phone or email
CREATE FUNCTION public.admin_find_customers(p_search text)
RETURNS TABLE(customer_id uuid, full_name text, phone text, email text, credit_balance numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  v_s text := btrim(coalesce(p_search, ''));
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF length(v_s) < 3 THEN RETURN; END IF;
  RETURN QUERY
  SELECT p.user_id, p.full_name, p.phone, p.email, COALESCE(w.balance, 0)
  FROM profiles p LEFT JOIN customer_wallets w ON w.user_id = p.user_id
  WHERE p.full_name ILIKE '%' || v_s || '%' OR p.phone ILIKE '%' || v_s || '%' OR p.email ILIKE '%' || v_s || '%'
  ORDER BY p.full_name NULLS LAST, p.user_id
  LIMIT 10;
END $$;
REVOKE ALL ON FUNCTION public.admin_find_customers(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_find_customers(text) TO authenticated, service_role;