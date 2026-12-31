-- ───────────── What each staff role may do ─────────────
CREATE FUNCTION public.staff_can(p_cap text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN false
    WHEN public.has_role(auth.uid(), 'admin'::public.app_role) THEN true
    ELSE COALESCE((
      SELECT CASE s.staff_role
        WHEN 'operations_manager' THEN p_cap IN ('bookings_view','bookings_assign','bookings_pricing','bookings_change','providers_view','providers_review','kyc_view')
        WHEN 'finance_manager' THEN p_cap IN ('bookings_view','providers_view','finance')
        WHEN 'support_manager' THEN p_cap IN ('bookings_view','bookings_change','providers_view')
        WHEN 'state_manager' THEN p_cap IN ('bookings_view','bookings_assign','bookings_pricing','bookings_change','providers_view','kyc_view')
        WHEN 'city_manager' THEN p_cap IN ('bookings_view','bookings_assign','bookings_change','providers_view','kyc_view')
        ELSE false
      END
      FROM public.staff_members s WHERE s.user_id = auth.uid() AND s.is_active), false)
  END
$fn$;

-- Central roles cover every place; State/Zone and City Managers only their assigned places and categories.
CREATE FUNCTION public.staff_area_match(p_city_id uuid, p_city text, p_state text, p_category_ids uuid[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN false
    WHEN public.has_role(auth.uid(), 'admin'::public.app_role) THEN true
    ELSE COALESCE((
      SELECT CASE
        WHEN s.staff_role IN ('operations_manager','finance_manager','support_manager') THEN true
        WHEN s.staff_role IN ('state_manager','city_manager') THEN EXISTS (
          SELECT 1
          FROM public.staff_assignments a
          LEFT JOIN public.service_cities c ON c.id = a.city_id
          WHERE a.user_id = s.user_id
            AND (a.category_id IS NULL OR a.category_id = ANY (COALESCE(p_category_ids, '{}'::uuid[])))
            AND (
              (a.city_id IS NOT NULL AND (a.city_id = p_city_id OR lower(btrim(c.name)) = lower(btrim(p_city))))
              OR (a.city_id IS NULL AND (
                    lower(btrim(a.state)) = lower(btrim(p_state))
                    OR EXISTS (SELECT 1 FROM public.service_cities c2
                               WHERE c2.id = p_city_id AND lower(btrim(c2.state)) = lower(btrim(a.state)))))
            ))
        ELSE false
      END
      FROM public.staff_members s WHERE s.user_id = auth.uid() AND s.is_active), false)
  END
$fn$;

CREATE FUNCTION public.staff_sees_booking(p_city_id uuid, p_city text, p_state text, p_service_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
  SELECT public.staff_area_match(p_city_id, p_city, p_state,
    ARRAY(SELECT s.category_id FROM public.services s WHERE s.id = p_service_id AND s.category_id IS NOT NULL))
$fn$;

CREATE FUNCTION public.staff_sees_provider(p_provider_id uuid, p_city text, p_state text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
  SELECT public.staff_area_match(NULL::uuid, p_city, p_state,
    ARRAY(SELECT DISTINCT s.category_id FROM public.provider_services ps JOIN public.services s ON s.id = ps.service_id
          WHERE ps.provider_id = p_provider_id AND s.category_id IS NOT NULL))
$fn$;

-- An action on one booking: the role must allow it and the booking must be in the person's area.
CREATE FUNCTION public.staff_may_booking(p_cap text, p_booking_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $fn$
  SELECT public.staff_can(p_cap) AND NOT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = p_booking_id AND NOT public.staff_sees_booking(b.city_id, b.city, b.state, b.service_id))
$fn$;

-- Money actions: Finance may act up to the large-amount limit; above it only the Admin / Super Admin.
CREATE FUNCTION public.staff_finance_ok(p_amount numeric) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $fn$
DECLARE
  v_limit numeric;
BEGIN
  IF NOT public.staff_can('finance') THEN RETURN false; END IF;
  IF public.has_role(auth.uid(), 'admin'::public.app_role) THEN RETURN true; END IF;
  SELECT large_amount_limit INTO v_limit FROM public.platform_settings;
  IF v_limit IS NOT NULL AND abs(COALESCE(p_amount, 0)) > v_limit THEN
    RAISE EXCEPTION 'This amount is above the Rs % limit for your role. Please ask the Super Admin to complete it.', round(v_limit);
  END IF;
  RETURN true;
END $fn$;

REVOKE EXECUTE ON FUNCTION public.staff_can(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_area_match(uuid, text, text, uuid[]) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_sees_booking(uuid, text, text, uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_sees_provider(uuid, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_may_booking(text, uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_finance_ok(numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_can(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_area_match(uuid, text, text, uuid[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_sees_booking(uuid, text, text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_sees_provider(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_may_booking(text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_finance_ok(numeric) TO authenticated, service_role;

-- ───────────── What each staff role may read ─────────────
CREATE POLICY bookings_select_staff ON public.bookings FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('bookings_view')) AND public.staff_sees_booking(city_id, city, state, service_id));

CREATE POLICY service_providers_select_staff ON public.service_providers FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('providers_view')) AND public.staff_sees_provider(id, city, state));

CREATE POLICY booking_reschedule_select_staff ON public.booking_reschedule_requests FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('bookings_change')) AND EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = booking_reschedule_requests.booking_id
      AND public.staff_sees_booking(b.city_id, b.city, b.state, b.service_id)));

CREATE POLICY provider_kyc_select_staff ON public.provider_kyc_documents FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('kyc_view')) AND EXISTS (
    SELECT 1 FROM public.service_providers sp
    WHERE sp.user_id = provider_kyc_documents.user_id
      AND public.staff_sees_provider(sp.id, sp.city, sp.state)));

CREATE POLICY kyc_download_staff ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'provider-kyc' AND (SELECT public.staff_can('kyc_view')) AND EXISTS (
    SELECT 1 FROM public.service_providers sp
    WHERE sp.user_id::text = (storage.foldername(name))[1]
      AND public.staff_sees_provider(sp.id, sp.city, sp.state)));

CREATE POLICY booking_refunds_select_finance ON public.booking_refunds FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY customer_wallets_select_finance ON public.customer_wallets FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY customer_wallet_ledger_select_finance ON public.customer_wallet_ledger FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY provider_wallets_select_finance ON public.provider_wallets FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY wallet_ledger_select_finance ON public.wallet_ledger FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY wallet_recharge_requests_select_finance ON public.wallet_recharge_requests FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY wallet_payout_requests_select_finance ON public.wallet_payout_requests FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY provider_payout_accounts_select_finance ON public.provider_payout_accounts FOR SELECT TO authenticated
  USING ((SELECT public.staff_can('finance')));
CREATE POLICY wallet_settings_select_staff ON public.wallet_settings FOR SELECT TO authenticated
  USING ((SELECT public.current_staff_role()) IS NOT NULL);

-- ───────────── Staff actions: swap the admin-only check for the role + area check ─────────────
DO $do$
DECLARE
  r record;
  v_def text;
  v_new text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('admin_assign_provider',             $e$public.staff_may_booking('bookings_assign', p_booking_id)$e$),
      ('admin_provider_assignment_options', $e$public.staff_may_booking('bookings_assign', p_booking_id)$e$),
      ('provider_assignment_reason',        $e$public.staff_may_booking('bookings_assign', p_booking_id)$e$),
      ('admin_cancel_booking',              $e$public.staff_may_booking('bookings_change', p_booking_id)$e$),
      ('admin_review_reschedule',           $e$public.staff_may_booking('bookings_change', (SELECT rr.booking_id FROM public.booking_reschedule_requests rr WHERE rr.id = p_request_id))$e$),
      ('admin_set_booking_amount',          $e$public.staff_may_booking('bookings_pricing', p_booking_id)$e$),
      ('admin_set_booking_advance',         $e$public.staff_may_booking('bookings_pricing', p_booking_id)$e$),
      ('admin_set_booking_commission',      $e$public.staff_may_booking('bookings_pricing', p_booking_id)$e$),
      ('admin_review_provider',             $e$public.staff_can('providers_review')$e$),
      ('admin_review_provider_document',    $e$public.staff_can('providers_review')$e$),
      ('admin_review_recharge',             $e$public.staff_can('finance')$e$),
      ('admin_review_payout_account',       $e$public.staff_can('finance')$e$),
      ('admin_set_wallet_rules',            $e$public.staff_can('finance')$e$),
      ('admin_find_customers',              $e$public.staff_can('finance')$e$),
      ('admin_adjust_wallet',               $e$public.staff_finance_ok(p_amount)$e$),
      ('admin_adjust_customer_credit',      $e$public.staff_finance_ok(p_amount)$e$),
      ('admin_review_payout',               $e$public.staff_finance_ok(CASE WHEN p_paid THEN (SELECT pr.amount FROM public.wallet_payout_requests pr WHERE pr.id = p_request_id) ELSE 0 END)$e$),
      ('admin_review_refund',               $e$public.staff_finance_ok(CASE WHEN p_approve THEN (SELECT rf.credit_amount + rf.bank_amount FROM public.booking_refunds rf WHERE rf.id = p_refund_id) ELSE 0 END)$e$)
    ) AS t(fn, expr)
  LOOP
    SELECT pg_get_functiondef(p.oid) INTO STRICT v_def
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = r.fn;

    v_new := replace(v_def, $g$public.has_role(auth.uid(),'admin')$g$, r.expr);
    v_new := replace(v_new, $g$has_role(auth.uid(), 'admin'::app_role)$g$, r.expr);
    IF v_new = v_def THEN
      RAISE EXCEPTION 'Admin check not found in %', r.fn;
    END IF;
    IF v_new ~ 'has_role\(' THEN
      RAISE EXCEPTION 'Unexpected remaining admin check in %', r.fn;
    END IF;
    EXECUTE v_new;
  END LOOP;
END $do$;