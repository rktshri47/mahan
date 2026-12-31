CREATE TABLE public.razorpay_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('booking', 'advance', 'booking_charge', 'membership')),
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  service_id uuid,
  plan public.membership_plan,
  amount numeric NOT NULL CHECK (amount > 0),
  credit_amount numeric NOT NULL DEFAULT 0 CHECK (credit_amount >= 0),
  rzp_order_id text UNIQUE,
  rzp_payment_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  paid_at timestamptz,
  used_booking_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX razorpay_orders_user_idx ON public.razorpay_orders (user_id, purpose, status);
CREATE INDEX razorpay_orders_booking_idx ON public.razorpay_orders (booking_id);

GRANT SELECT ON public.razorpay_orders TO authenticated;
GRANT ALL ON public.razorpay_orders TO service_role;
ALTER TABLE public.razorpay_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY razorpay_orders_select ON public.razorpay_orders FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

ALTER TABLE public.wallet_settings ALTER COLUMN demo_payments_enabled SET DEFAULT false;

-- Memberships are created only by a confirmed payment (or an admin).
DROP POLICY IF EXISTS memberships_insert ON public.user_memberships;
CREATE POLICY memberships_insert_admin ON public.user_memberships FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

-- What a customer still owes for a booking or its advance, and how it splits between credit and online.
CREATE OR REPLACE FUNCTION public.customer_quote_booking_payment(p_booking_id uuid, p_kind text, p_use_credit boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_b bookings%ROWTYPE;
  v_paid numeric;
  v_due numeric;
  v_credit numeric := 0;
  v_balance numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_kind NOT IN ('booking', 'advance') THEN RAISE EXCEPTION 'Unknown payment'; END IF;
  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id AND user_id = auth.uid();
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
    SELECT balance INTO v_balance FROM customer_wallets WHERE user_id = auth.uid();
    v_credit := LEAST(COALESCE(v_balance, 0), v_due);
  END IF;
  RETURN jsonb_build_object('due', v_due, 'credit', v_credit, 'online', v_due - v_credit, 'reference', v_b.booking_reference);
END $function$;
REVOKE ALL ON FUNCTION public.customer_quote_booking_payment(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_quote_booking_payment(uuid, text, boolean) TO authenticated, service_role;

-- Paying fully with Customer Credit. Any online part goes through Razorpay and is recorded by razorpay_fulfil_order.
CREATE OR REPLACE FUNCTION public.customer_pay_booking(p_booking_id uuid, p_kind text, p_use_credit boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_b bookings%ROWTYPE;
  v_paid numeric;
  v_due numeric;
  v_credit numeric := 0;
  v_balance numeric;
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
  IF v_due - v_credit > 0 THEN
    RAISE EXCEPTION 'Please pay the remaining amount online';
  END IF;

  PERFORM customer_wallet_post_entry(auth.uid(), 'booking_payment', -v_credit, v_b.id, v_b.booking_reference,
                                     'Paid for booking ' || v_b.booking_reference, auth.uid());
  INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id, paid_at, purpose)
  VALUES (v_b.id, v_credit, 'wallet_credit', 'completed',
          'CREDIT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)), now(), p_kind);

  IF v_paid + v_due >= v_b.total_amount THEN
    UPDATE bookings SET payment_method = 'online', payment_status = 'completed', updated_at = now() WHERE id = v_b.id;
  ELSE
    UPDATE bookings SET advance_paid_at = now(), updated_at = now() WHERE id = v_b.id;
  END IF;
  RETURN jsonb_build_object('credit_used', v_credit, 'online_paid', 0);
END $function$;

-- Records a Razorpay payment the server has confirmed. Runs once per order; only the server may call it.
CREATE OR REPLACE FUNCTION public.razorpay_fulfil_order(p_order_id uuid, p_payment_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_o razorpay_orders%ROWTYPE;
  v_b bookings%ROWTYPE;
  v_paid numeric;
  v_remaining numeric;
  v_credit numeric := 0;
  v_balance numeric;
  v_period interval;
  v_membership uuid;
BEGIN
  UPDATE razorpay_orders
  SET status = 'paid', paid_at = now(), rzp_payment_id = p_payment_id, updated_at = now()
  WHERE id = p_order_id AND status = 'pending'
  RETURNING * INTO v_o;
  IF NOT FOUND THEN RETURN jsonb_build_object('fulfilled', false); END IF;

  IF v_o.purpose = 'membership' THEN
    v_period := CASE WHEN v_o.plan = 'annual' THEN interval '365 days' ELSE interval '30 days' END;
    SELECT id INTO v_membership FROM user_memberships
    WHERE user_id = v_o.user_id AND status = 'active' AND expires_at > now()
    ORDER BY expires_at DESC LIMIT 1 FOR UPDATE;
    IF v_membership IS NOT NULL THEN
      UPDATE user_memberships
      SET expires_at = expires_at + v_period, amount_paid = amount_paid + v_o.amount, plan = v_o.plan,
          payment_method = 'razorpay', auto_renew = false
      WHERE id = v_membership;
    ELSE
      INSERT INTO user_memberships (user_id, plan, status, started_at, expires_at, amount_paid, payment_method, auto_renew)
      VALUES (v_o.user_id, v_o.plan, 'active', now(), now() + v_period, v_o.amount, 'razorpay', false);
    END IF;

  ELSIF v_o.purpose IN ('booking', 'advance') THEN
    SELECT * INTO v_b FROM bookings WHERE id = v_o.booking_id FOR UPDATE;
    IF FOUND THEN
      SELECT COALESCE(sum(p.amount), 0) INTO v_paid FROM payments p
      WHERE p.booking_id = v_b.id AND p.payment_status = 'completed' AND p.payment_method <> 'cash_on_delivery';

      INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id, paid_at, purpose)
      VALUES (v_b.id, v_o.amount, 'razorpay', 'completed', COALESCE(p_payment_id, v_o.rzp_order_id), now(), v_o.purpose);

      v_remaining := GREATEST(COALESCE(v_b.total_amount, 0) - v_paid - v_o.amount, 0);
      IF v_o.credit_amount > 0 AND v_remaining > 0 THEN
        SELECT balance INTO v_balance FROM customer_wallets WHERE user_id = v_o.user_id FOR UPDATE;
        v_credit := LEAST(COALESCE(v_balance, 0), v_o.credit_amount, v_remaining);
        IF v_credit > 0 THEN
          PERFORM customer_wallet_post_entry(v_o.user_id, 'booking_payment', -v_credit, v_b.id, v_b.booking_reference,
                                             'Paid for booking ' || v_b.booking_reference, v_o.user_id);
          INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id, paid_at, purpose)
          VALUES (v_b.id, v_credit, 'wallet_credit', 'completed',
                  'CREDIT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)), now(), v_o.purpose);
        END IF;
      END IF;

      IF v_b.status NOT IN ('completed', 'cancelled') THEN
        IF v_paid + v_o.amount + v_credit >= COALESCE(v_b.total_amount, 0) THEN
          UPDATE bookings SET payment_method = 'online', payment_status = 'completed', updated_at = now() WHERE id = v_b.id;
        ELSE
          UPDATE bookings SET advance_paid_at = COALESCE(advance_paid_at, now()), updated_at = now() WHERE id = v_b.id;
        END IF;
      END IF;
    END IF;
  END IF;
  -- A booking charge is linked to its booking when the booking is created (set_booking_charge_status).
  RETURN jsonb_build_object('fulfilled', true, 'purpose', v_o.purpose);
END $function$;
REVOKE ALL ON FUNCTION public.razorpay_fulfil_order(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.razorpay_fulfil_order(uuid, text) TO service_role;

-- The database, not the browser, decides a new booking's charge and whether it is paid.
CREATE OR REPLACE FUNCTION public.set_booking_charge_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_charge numeric;
  v_pro boolean;
  v_order uuid;
BEGIN
  IF session_user NOT IN ('authenticated', 'anon', 'authenticator') THEN
    RETURN NEW;
  END IF;

  SELECT c.booking_charge INTO v_charge FROM service_category_charges c
  WHERE c.service_id = NEW.service_id AND c.is_active = true LIMIT 1;
  v_charge := COALESCE(v_charge, 0);
  v_pro := EXISTS (SELECT 1 FROM user_memberships m
                   WHERE m.user_id = NEW.user_id AND m.status = 'active' AND m.expires_at > now());

  NEW.booking_charge := v_charge;
  NEW.is_pro_member := v_pro;
  IF v_pro THEN
    NEW.booking_charge_status := 'waived';
  ELSIF v_charge <= 0 THEN
    NEW.booking_charge_status := 'pending';
  ELSE
    SELECT o.id INTO v_order FROM razorpay_orders o
    WHERE o.user_id = NEW.user_id AND o.purpose = 'booking_charge' AND o.status = 'paid'
      AND o.used_booking_id IS NULL AND o.amount >= v_charge
    ORDER BY (o.service_id IS NOT DISTINCT FROM NEW.service_id) DESC, o.paid_at
    LIMIT 1 FOR UPDATE;
    IF v_order IS NOT NULL THEN
      UPDATE razorpay_orders SET used_booking_id = NEW.id, updated_at = now() WHERE id = v_order;
      NEW.booking_charge_status := 'paid';
    ELSE
      NEW.booking_charge_status := 'pending';
    END IF;
  END IF;
  RETURN NEW;
END $function$;

CREATE TRIGGER set_booking_charge_status BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_booking_charge_status();