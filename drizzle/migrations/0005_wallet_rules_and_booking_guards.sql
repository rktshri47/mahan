ALTER TABLE public.wallet_settings
  ADD COLUMN recharge_upi_id text,
  ADD COLUMN recharge_payee_name text;

-- Why a provider cannot accept new jobs right now (NULL = allowed)
CREATE FUNCTION public.wallet_accept_block_reason(p_provider_id uuid)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_sp RECORD;
  v_w RECORD;
  v_min numeric;
BEGIN
  SELECT id, user_id, status INTO v_sp FROM service_providers WHERE id = p_provider_id;
  IF NOT FOUND THEN
    RETURN 'Provider not found';
  END IF;
  IF auth.uid() IS NULL
     OR (v_sp.user_id <> auth.uid() AND NOT has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF v_sp.status <> 'approved' THEN
    RETURN 'Your provider account is not approved yet';
  END IF;

  SELECT balance, min_balance_override, status INTO v_w
  FROM provider_wallets WHERE provider_id = p_provider_id;
  SELECT min_balance INTO v_min FROM wallet_settings LIMIT 1;
  v_min := COALESCE(v_w.min_balance_override, v_min, 0);

  IF v_w.status = 'frozen' THEN
    RETURN 'Your wallet is on hold. Please contact the admin.';
  END IF;
  IF COALESCE(v_w.balance, 0) < v_min THEN
    RETURN format('Wallet balance is below the minimum of Rs %s. Please recharge to accept new jobs.', v_min);
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.wallet_accept_block_reason(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wallet_accept_block_reason(uuid) TO authenticated, service_role;

-- Bookings: what customers and providers may change directly
CREATE OR REPLACE FUNCTION public.guard_booking_commission_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  v_is_provider boolean;
  v_is_customer boolean;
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
     OR NEW.is_pro_member IS DISTINCT FROM OLD.is_pro_member THEN
    RAISE EXCEPTION 'This booking detail can only be changed by the admin';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    v_is_customer := OLD.user_id = auth.uid();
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
    ELSIF v_is_customer AND NEW.status = 'cancelled'
          AND OLD.status IN ('submitted', 'assigned', 'confirmed', 'accepted') THEN
      NULL;
    ELSE
      RAISE EXCEPTION 'This status change is not allowed';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Admin: set or waive the commission of one booking
CREATE FUNCTION public.admin_set_booking_commission(p_booking_id uuid, p_amount numeric, p_waive boolean)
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

  IF p_amount > 0 AND v_b.status = 'completed' AND v_b.provider_id IS NOT NULL
     AND COALESCE(v_b.payment_method, 'cash_on_delivery') = 'cash_on_delivery' THEN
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
REVOKE ALL ON FUNCTION public.admin_set_booking_commission(uuid, numeric, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_booking_commission(uuid, numeric, boolean) TO authenticated, service_role;

-- Admin: per-provider minimum balance and hold
CREATE FUNCTION public.admin_set_wallet_rules(p_provider_id uuid, p_min_balance_override numeric, p_frozen boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF p_min_balance_override IS NOT NULL AND p_min_balance_override < 0 THEN
    RAISE EXCEPTION 'Minimum balance must be zero or more';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM service_providers WHERE id = p_provider_id) THEN
    RAISE EXCEPTION 'Provider not found';
  END IF;

  INSERT INTO provider_wallets (provider_id) VALUES (p_provider_id)
  ON CONFLICT (provider_id) DO NOTHING;

  UPDATE provider_wallets
  SET min_balance_override = p_min_balance_override,
      status = CASE WHEN p_frozen THEN 'frozen' ELSE 'active' END,
      updated_at = now()
  WHERE provider_id = p_provider_id;
  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_wallet_rules(uuid, numeric, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_wallet_rules(uuid, numeric, boolean) TO authenticated, service_role;