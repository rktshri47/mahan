ALTER TABLE public.wallet_settings
  ADD COLUMN demo_payments_enabled boolean NOT NULL DEFAULT true;

CREATE FUNCTION public.is_demo_payment_enabled()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COALESCE((SELECT ws.demo_payments_enabled FROM wallet_settings ws LIMIT 1), false);
$$;
REVOKE ALL ON FUNCTION public.is_demo_payment_enabled() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_demo_payment_enabled() TO authenticated, service_role;

-- Admin: set the job amount of one booking
CREATE FUNCTION public.admin_set_booking_amount(p_booking_id uuid, p_amount numeric)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_b RECORD;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Job amount must be more than zero';
  END IF;

  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF v_b.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'The amount of a completed or cancelled booking cannot be changed';
  END IF;
  IF EXISTS (SELECT 1 FROM payments p
             WHERE p.booking_id = v_b.id AND p.payment_status = 'completed'
               AND p.payment_method <> 'cash_on_delivery') THEN
    RAISE EXCEPTION 'The customer has already paid online for this booking';
  END IF;

  UPDATE bookings SET total_amount = p_amount, updated_at = now() WHERE id = v_b.id;
  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_booking_amount(uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_booking_amount(uuid, numeric) TO authenticated, service_role;

-- Customer: pay the job amount online in demo mode
CREATE FUNCTION public.customer_pay_booking_demo(p_booking_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_b RECORD;
  v_txn text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF NOT is_demo_payment_enabled() THEN
    RAISE EXCEPTION 'Online payment is not available yet';
  END IF;

  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF v_b.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'This booking can no longer be paid online';
  END IF;
  IF COALESCE(v_b.total_amount, 0) <= 0 THEN
    RAISE EXCEPTION 'The amount for this booking has not been set yet';
  END IF;
  IF EXISTS (SELECT 1 FROM payments p
             WHERE p.booking_id = v_b.id AND p.payment_status = 'completed'
               AND p.payment_method <> 'cash_on_delivery') THEN
    RAISE EXCEPTION 'This booking is already paid';
  END IF;

  v_txn := 'DEMO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id, paid_at)
  VALUES (v_b.id, v_b.total_amount, 'demo_online', 'completed', v_txn, now());

  UPDATE bookings
  SET payment_method = 'online', payment_status = 'completed', updated_at = now()
  WHERE id = v_b.id;

  RETURN v_txn;
END;
$$;
REVOKE ALL ON FUNCTION public.customer_pay_booking_demo(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.customer_pay_booking_demo(uuid) TO authenticated, service_role;

-- Provider completes a job: online money goes to the wallet, commission comes out of it
CREATE OR REPLACE FUNCTION public.confirm_payment_and_complete_booking(booking_id uuid, provider_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  provider_record RECORD;
  booking_record RECORD;
  v_charge boolean;
  v_paid numeric;
  v_demo boolean;
BEGIN
  IF auth.uid() IS NULL OR provider_user_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  SELECT id INTO provider_record
  FROM service_providers
  WHERE user_id = provider_user_id AND status = 'approved';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Provider not found or not approved';
  END IF;

  SELECT * INTO booking_record
  FROM bookings b
  WHERE b.id = confirm_payment_and_complete_booking.booking_id AND b.provider_id = provider_record.id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found or not assigned to this provider';
  END IF;

  IF booking_record.status != 'in_progress' THEN
    RAISE EXCEPTION 'Booking must be in progress to confirm payment and complete';
  END IF;

  SELECT COALESCE(sum(p.amount), 0), COALESCE(bool_or(p.payment_method = 'demo_online'), false)
  INTO v_paid, v_demo
  FROM payments p
  WHERE p.booking_id = booking_record.id AND p.payment_status = 'completed'
    AND p.payment_method <> 'cash_on_delivery';

  IF v_paid > 0 THEN
    PERFORM wallet_post_entry(
      provider_record.id, 'job_earning_credit', v_paid,
      booking_record.id, booking_record.booking_reference,
      'Online payment for booking ' || booking_record.booking_reference
        || CASE WHEN v_demo THEN ' (demo payment)' ELSE '' END,
      auth.uid());
  END IF;

  v_charge := COALESCE(booking_record.commission_amount, 0) > 0
              AND booking_record.commission_status = 'pending';

  IF v_charge THEN
    PERFORM wallet_post_entry(
      provider_record.id, 'commission_deduct', -booking_record.commission_amount,
      booking_record.id, booking_record.booking_reference,
      'Commission for booking ' || booking_record.booking_reference, auth.uid());
  END IF;

  UPDATE bookings b
  SET payment_confirmed_at = now(),
      payment_confirmed_by = provider_record.id,
      payment_status = 'completed',
      status = 'completed',
      completed_at = now(),
      commission_status = CASE WHEN v_charge THEN 'deducted' ELSE b.commission_status END,
      commission_deducted_at = CASE WHEN v_charge THEN now() ELSE b.commission_deducted_at END,
      updated_at = now()
  WHERE b.id = booking_record.id;

  RETURN TRUE;
END;
$$;

-- Commission set after completion is charged for online jobs as well
CREATE OR REPLACE FUNCTION public.admin_set_booking_commission(p_booking_id uuid, p_amount numeric, p_waive boolean)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_b RECORD;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  SELECT * INTO v_b FROM bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;
  IF v_b.commission_status IN ('deducted', 'refunded') THEN
    RAISE EXCEPTION 'Commission for this booking has already been charged';
  END IF;

  IF p_waive THEN
    UPDATE bookings SET commission_amount = 0, commission_status = 'waived' WHERE id = p_booking_id;
    RETURN 'waived';
  END IF;

  IF p_amount IS NULL OR p_amount < 0 THEN
    RAISE EXCEPTION 'Commission must be zero or more';
  END IF;

  IF p_amount > 0 AND v_b.status = 'completed' AND v_b.provider_id IS NOT NULL THEN
    PERFORM wallet_post_entry(
      v_b.provider_id, 'commission_deduct', -p_amount, v_b.id, v_b.booking_reference,
      'Commission for booking ' || v_b.booking_reference, auth.uid());
    UPDATE bookings
    SET commission_amount = p_amount, commission_status = 'deducted', commission_deducted_at = now()
    WHERE id = p_booking_id;
    RETURN 'deducted';
  END IF;

  UPDATE bookings SET commission_amount = p_amount, commission_status = 'pending' WHERE id = p_booking_id;
  RETURN 'pending';
END;
$$;