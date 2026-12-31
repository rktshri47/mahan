-- 1. Approved providers may edit their own profile; sensitive fields stay admin-only
ALTER POLICY service_providers_update ON public.service_providers
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  )
  WITH CHECK (
    user_id = (SELECT auth.uid())
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

CREATE FUNCTION public.guard_provider_protected_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    IF NEW.status IS DISTINCT FROM OLD.status
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.average_rating IS DISTINCT FROM OLD.average_rating
       OR NEW.total_reviews IS DISTINCT FROM OLD.total_reviews
       OR NEW.services_completed IS DISTINCT FROM OLD.services_completed
       OR NEW.response_time_avg IS DISTINCT FROM OLD.response_time_avg
       OR NEW.badges IS DISTINCT FROM OLD.badges
       OR NEW.verification_notes IS DISTINCT FROM OLD.verification_notes
       OR NEW.approved_date IS DISTINCT FROM OLD.approved_date
       OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
       OR NEW.application_date IS DISTINCT FROM OLD.application_date THEN
      RAISE EXCEPTION 'Only an admin can change approval, rating or verification details';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER guard_provider_protected_fields
BEFORE UPDATE ON public.service_providers
FOR EACH ROW EXECUTE FUNCTION public.guard_provider_protected_fields();

-- 2. Per-job commission on bookings (admin-set)
ALTER TABLE public.bookings
  ADD COLUMN commission_amount numeric CHECK (commission_amount >= 0),
  ADD COLUMN commission_status text NOT NULL DEFAULT 'pending'
    CHECK (commission_status IN ('pending', 'deducted', 'refunded', 'waived')),
  ADD COLUMN commission_deducted_at timestamptz;

CREATE FUNCTION public.guard_booking_commission_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.commission_amount := NULL;
      NEW.commission_status := 'pending';
      NEW.commission_deducted_at := NULL;
    ELSIF NEW.commission_amount IS DISTINCT FROM OLD.commission_amount
       OR NEW.commission_status IS DISTINCT FROM OLD.commission_status
       OR NEW.commission_deducted_at IS DISTINCT FROM OLD.commission_deducted_at THEN
      RAISE EXCEPTION 'Only an admin can set the commission for a booking';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER guard_booking_commission_fields
BEFORE INSERT OR UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.guard_booking_commission_fields();

-- 3. Wallet settings (single row)
CREATE TABLE public.wallet_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  min_balance numeric NOT NULL DEFAULT 1000 CHECK (min_balance >= 0),
  default_commission numeric NOT NULL DEFAULT 0 CHECK (default_commission >= 0),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.wallet_settings TO authenticated;
GRANT ALL ON public.wallet_settings TO service_role;
ALTER TABLE public.wallet_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallet_settings_select ON public.wallet_settings FOR SELECT TO authenticated
  USING (
    (SELECT public.has_role((SELECT auth.uid()), 'provider'::public.app_role))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
CREATE POLICY wallet_settings_update_admin ON public.wallet_settings FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER update_wallet_settings_updated_at BEFORE UPDATE ON public.wallet_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.wallet_settings (id, min_balance, default_commission) VALUES (true, 1000, 0);

-- 4. Provider wallets
CREATE TABLE public.provider_wallets (
  provider_id uuid PRIMARY KEY REFERENCES public.service_providers(id) ON DELETE CASCADE,
  balance numeric NOT NULL DEFAULT 0,
  min_balance_override numeric CHECK (min_balance_override >= 0),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen')),
  last_transaction_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.provider_wallets TO authenticated;
GRANT ALL ON public.provider_wallets TO service_role;
ALTER TABLE public.provider_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY provider_wallets_select ON public.provider_wallets FOR SELECT TO authenticated
  USING (
    provider_id IN (SELECT sp.id FROM public.service_providers sp WHERE sp.user_id = (SELECT auth.uid()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

-- 5. Wallet ledger (append-only history)
CREATE TABLE public.wallet_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  entry_type text NOT NULL CHECK (entry_type IN (
    'admin_credit', 'admin_debit', 'manual_recharge', 'commission_deduct',
    'job_earning_credit', 'refund_credit', 'payout_debit')),
  amount numeric NOT NULL CHECK (amount <> 0),
  balance_before numeric NOT NULL,
  balance_after numeric NOT NULL,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  reference text,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wallet_ledger_provider_created_idx ON public.wallet_ledger (provider_id, created_at DESC);
CREATE INDEX wallet_ledger_booking_idx ON public.wallet_ledger (booking_id) WHERE booking_id IS NOT NULL;
CREATE UNIQUE INDEX wallet_ledger_one_charge_per_booking
  ON public.wallet_ledger (booking_id, entry_type)
  WHERE booking_id IS NOT NULL AND entry_type IN ('commission_deduct', 'job_earning_credit');
GRANT SELECT ON public.wallet_ledger TO authenticated;
GRANT ALL ON public.wallet_ledger TO service_role;
ALTER TABLE public.wallet_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallet_ledger_select ON public.wallet_ledger FOR SELECT TO authenticated
  USING (
    provider_id IN (SELECT sp.id FROM public.service_providers sp WHERE sp.user_id = (SELECT auth.uid()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

-- 6. Recharge requests (UPI + UTR, approved by admin)
CREATE TABLE public.wallet_recharge_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  reference text NOT NULL CHECK (length(btrim(reference)) > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  ledger_entry_id uuid REFERENCES public.wallet_ledger(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wallet_recharge_requests_provider_idx ON public.wallet_recharge_requests (provider_id, created_at DESC);
CREATE INDEX wallet_recharge_requests_pending_idx ON public.wallet_recharge_requests (created_at) WHERE status = 'pending';
CREATE INDEX wallet_recharge_requests_ledger_idx ON public.wallet_recharge_requests (ledger_entry_id) WHERE ledger_entry_id IS NOT NULL;
CREATE UNIQUE INDEX wallet_recharge_requests_reference_once
  ON public.wallet_recharge_requests (reference) WHERE status <> 'rejected';
GRANT SELECT, INSERT ON public.wallet_recharge_requests TO authenticated;
GRANT ALL ON public.wallet_recharge_requests TO service_role;
ALTER TABLE public.wallet_recharge_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallet_recharge_requests_select ON public.wallet_recharge_requests FOR SELECT TO authenticated
  USING (
    provider_id IN (SELECT sp.id FROM public.service_providers sp WHERE sp.user_id = (SELECT auth.uid()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
CREATE POLICY wallet_recharge_requests_insert ON public.wallet_recharge_requests FOR INSERT TO authenticated
  WITH CHECK (
    provider_id IN (SELECT sp.id FROM public.service_providers sp WHERE sp.user_id = (SELECT auth.uid()))
    AND status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND ledger_entry_id IS NULL
    AND admin_notes IS NULL
  );
CREATE TRIGGER update_wallet_recharge_requests_updated_at BEFORE UPDATE ON public.wallet_recharge_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 7. Internal: post one ledger entry and move the balance (never callable from the app directly)
CREATE FUNCTION public.wallet_post_entry(
  p_provider_id uuid, p_entry_type text, p_amount numeric,
  p_booking_id uuid, p_reference text, p_notes text, p_created_by uuid
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_before numeric;
  v_after numeric;
  v_id uuid;
BEGIN
  IF p_amount IS NULL OR p_amount = 0 THEN
    RAISE EXCEPTION 'Amount must not be zero';
  END IF;

  INSERT INTO provider_wallets (provider_id) VALUES (p_provider_id)
  ON CONFLICT (provider_id) DO NOTHING;

  SELECT balance INTO v_before FROM provider_wallets
  WHERE provider_id = p_provider_id FOR UPDATE;

  v_after := v_before + p_amount;

  INSERT INTO wallet_ledger (provider_id, entry_type, amount, balance_before, balance_after,
                             booking_id, reference, notes, created_by)
  VALUES (p_provider_id, p_entry_type, p_amount, v_before, v_after,
          p_booking_id, p_reference, p_notes, p_created_by)
  RETURNING id INTO v_id;

  UPDATE provider_wallets
  SET balance = v_after, last_transaction_at = now(), updated_at = now()
  WHERE provider_id = p_provider_id;

  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.wallet_post_entry(uuid, text, numeric, uuid, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wallet_post_entry(uuid, text, numeric, uuid, text, text, uuid) TO service_role;

-- 8. Admin: give credit or adjust a wallet at any time
CREATE FUNCTION public.admin_adjust_wallet(
  p_provider_id uuid, p_amount numeric, p_entry_type text, p_reference text, p_notes text
) RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_balance numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be greater than zero';
  END IF;
  IF p_entry_type NOT IN ('admin_credit', 'admin_debit') THEN
    RAISE EXCEPTION 'Unknown adjustment type';
  END IF;
  IF p_notes IS NULL OR length(btrim(p_notes)) = 0 THEN
    RAISE EXCEPTION 'A reason is required';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM service_providers WHERE id = p_provider_id) THEN
    RAISE EXCEPTION 'Provider not found';
  END IF;

  PERFORM wallet_post_entry(
    p_provider_id, p_entry_type,
    CASE WHEN p_entry_type = 'admin_credit' THEN p_amount ELSE -p_amount END,
    NULL, NULLIF(btrim(p_reference), ''), btrim(p_notes), auth.uid());

  SELECT balance INTO v_balance FROM provider_wallets WHERE provider_id = p_provider_id;
  RETURN v_balance;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_adjust_wallet(uuid, numeric, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_wallet(uuid, numeric, text, text, text) TO authenticated, service_role;

-- 9. Admin: approve or reject a recharge request
CREATE FUNCTION public.admin_review_recharge(p_request_id uuid, p_approve boolean, p_notes text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_req wallet_recharge_requests%ROWTYPE;
  v_entry uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  SELECT * INTO v_req FROM wallet_recharge_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recharge request not found';
  END IF;
  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'This recharge request has already been reviewed';
  END IF;

  IF p_approve THEN
    v_entry := wallet_post_entry(v_req.provider_id, 'manual_recharge', v_req.amount,
                                 NULL, v_req.reference, NULLIF(btrim(p_notes), ''), auth.uid());
  END IF;

  UPDATE wallet_recharge_requests
  SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
      admin_notes = NULLIF(btrim(p_notes), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      ledger_entry_id = v_entry
  WHERE id = p_request_id;

  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_review_recharge(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_recharge(uuid, boolean, text) TO authenticated, service_role;

-- 10. Provider declines a job: booking returns to the admin instead of being cancelled
CREATE FUNCTION public.provider_decline_booking(p_booking_id uuid, p_reason text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_provider RECORD;
  v_booking RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF p_reason IS NULL OR length(btrim(p_reason)) < 3 THEN
    RAISE EXCEPTION 'Please give a reason for declining';
  END IF;

  SELECT id, business_name INTO v_provider FROM service_providers WHERE user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Provider not found';
  END IF;

  SELECT id, status INTO v_booking FROM bookings
  WHERE id = p_booking_id AND provider_id = v_provider.id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found or not assigned to this provider';
  END IF;
  IF v_booking.status <> 'assigned' THEN
    RAISE EXCEPTION 'Only a newly assigned job can be declined';
  END IF;

  UPDATE bookings
  SET provider_id = NULL, assigned_at = NULL, assigned_by = NULL,
      status = 'submitted', updated_at = now()
  WHERE id = p_booking_id;

  INSERT INTO booking_status_history (booking_id, status, changed_by, notes)
  VALUES (p_booking_id, 'submitted', auth.uid(),
          'Declined by ' || v_provider.business_name || ': ' || btrim(p_reason));

  RETURN TRUE;
END;
$$;
REVOKE ALL ON FUNCTION public.provider_decline_booking(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.provider_decline_booking(uuid, text) TO authenticated, service_role;

-- 11. Completing a job: deduct the admin-set commission for cash jobs
CREATE OR REPLACE FUNCTION public.confirm_payment_and_complete_booking(booking_id uuid, provider_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  provider_record RECORD;
  booking_record RECORD;
  v_charge boolean;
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

  v_charge := COALESCE(booking_record.commission_amount, 0) > 0
              AND booking_record.commission_status = 'pending'
              AND COALESCE(booking_record.payment_method, 'cash_on_delivery') = 'cash_on_delivery';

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
$function$;

-- 12. A wallet is created when a provider is approved
CREATE FUNCTION public.ensure_provider_wallet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'approved' THEN
    INSERT INTO provider_wallets (provider_id) VALUES (NEW.id)
    ON CONFLICT (provider_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.ensure_provider_wallet() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER ensure_provider_wallet
AFTER INSERT OR UPDATE OF status ON public.service_providers
FOR EACH ROW EXECUTE FUNCTION public.ensure_provider_wallet();

INSERT INTO public.provider_wallets (provider_id)
SELECT id FROM public.service_providers WHERE status = 'approved'
ON CONFLICT (provider_id) DO NOTHING;

-- 13. Real figures for the admin analytics screen (runs with the caller's own access)
CREATE FUNCTION public.get_admin_analytics()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  WITH months AS (
    SELECT generate_series(date_trunc('month', now()) - interval '5 months',
                           date_trunc('month', now()), interval '1 month') AS m
  ),
  trend AS (
    SELECT mo.m,
           count(b.id) AS bookings,
           COALESCE(sum(b.total_amount) FILTER (WHERE b.status = 'completed'), 0) AS revenue,
           round(avg(b.customer_rating), 1) AS rating,
           count(b.customer_rating) AS reviews
    FROM months mo
    LEFT JOIN bookings b ON date_trunc('month', b.created_at) = mo.m
    GROUP BY mo.m
  ),
  svc AS (
    SELECT service_type, count(*) AS c FROM bookings GROUP BY service_type ORDER BY c DESC LIMIT 8
  ),
  svc_total AS (SELECT COALESCE(sum(c), 0) AS t FROM svc),
  prov AS (
    SELECT sp.business_name, COALESCE(sp.average_rating, 0) AS rating,
           count(b.id) AS jobs, COALESCE(sum(b.total_amount), 0) AS earnings
    FROM service_providers sp
    JOIN bookings b ON b.provider_id = sp.id AND b.status = 'completed'
    GROUP BY sp.id, sp.business_name, sp.average_rating
    ORDER BY jobs DESC, earnings DESC
    LIMIT 5
  ),
  led AS (
    SELECT COALESCE(-sum(amount) FILTER (WHERE entry_type = 'commission_deduct'), 0) AS commission,
           COALESCE(sum(amount) FILTER (WHERE entry_type = 'manual_recharge'), 0) AS recharges,
           COALESCE(sum(amount) FILTER (WHERE entry_type = 'admin_credit'), 0) AS credits
    FROM wallet_ledger
  ),
  done AS (
    SELECT COALESCE(sum(total_amount), 0) AS v FROM bookings WHERE status = 'completed'
  )
  SELECT jsonb_build_object(
    'bookingTrends', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', to_char(m, 'Mon'), 'bookings', bookings, 'revenue', revenue) ORDER BY m), '[]'::jsonb) FROM trend),
    'customerSatisfaction', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', to_char(m, 'Mon'), 'rating', rating, 'reviews', reviews) ORDER BY m), '[]'::jsonb) FROM trend),
    'servicePopularity', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'service', service_type, 'count', c,
        'percentage', CASE WHEN t > 0 THEN round(100.0 * c / t) ELSE 0 END) ORDER BY c DESC), '[]'::jsonb)
        FROM svc, svc_total),
    'providerPerformance', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'name', business_name, 'rating', rating, 'jobs', jobs, 'earnings', earnings)
        ORDER BY jobs DESC, earnings DESC), '[]'::jsonb) FROM prov),
    'revenueBreakdown', jsonb_build_array(
        jsonb_build_object('category', 'Completed job value', 'amount', (SELECT v FROM done)),
        jsonb_build_object('category', 'Commission collected', 'amount', (SELECT commission FROM led)),
        jsonb_build_object('category', 'Wallet recharges received', 'amount', (SELECT recharges FROM led)),
        jsonb_build_object('category', 'Credit given by admin', 'amount', (SELECT credits FROM led)))
  );
$$;
REVOKE ALL ON FUNCTION public.get_admin_analytics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_analytics() TO authenticated, service_role;