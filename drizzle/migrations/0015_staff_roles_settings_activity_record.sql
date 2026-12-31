
-- ───────────── Tables ─────────────
CREATE TABLE public.staff_members (
  user_id uuid PRIMARY KEY,
  staff_role text NOT NULL CHECK (staff_role IN ('super_admin','admin','operations_manager','finance_manager','support_manager','state_manager','city_manager')),
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  added_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.staff_members TO authenticated;
GRANT ALL ON public.staff_members TO service_role;
ALTER TABLE public.staff_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.staff_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.staff_members(user_id) ON DELETE CASCADE,
  city_id uuid REFERENCES public.service_cities(id),
  state text,
  category_id uuid REFERENCES public.service_categories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (city_id IS NOT NULL OR state IS NOT NULL)
);
CREATE UNIQUE INDEX staff_assignments_unique_idx ON public.staff_assignments
  (user_id, COALESCE(city_id, '00000000-0000-0000-0000-000000000000'::uuid), COALESCE(state, ''), COALESCE(category_id, '00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX staff_assignments_city_idx ON public.staff_assignments (city_id);
CREATE INDEX staff_assignments_category_idx ON public.staff_assignments (category_id);
GRANT SELECT ON public.staff_assignments TO authenticated;
GRANT ALL ON public.staff_assignments TO service_role;
ALTER TABLE public.staff_assignments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.platform_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  large_amount_limit numeric NOT NULL DEFAULT 5000 CHECK (large_amount_limit > 0),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.platform_settings (id, large_amount_limit) VALUES (true, 5000);

CREATE TABLE public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  actor_name text,
  actor_role text,
  section text NOT NULL,
  action text NOT NULL CHECK (action IN ('insert','update','delete')),
  entity_table text NOT NULL,
  entity_id text,
  entity_label text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  amount numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_created_idx ON public.activity_log (created_at DESC, id);
CREATE INDEX activity_log_section_idx ON public.activity_log (section, created_at DESC);
GRANT SELECT ON public.activity_log TO authenticated;
GRANT ALL ON public.activity_log TO service_role;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

-- Existing admins join the staff list: the earliest one is the Super Admin (owner).
INSERT INTO public.staff_members (user_id, staff_role)
SELECT user_id, CASE WHEN row_number() OVER (ORDER BY created_at, user_id) = 1 THEN 'super_admin' ELSE 'admin' END
FROM public.user_roles WHERE role = 'admin';

-- ───────────── Role helpers ─────────────
CREATE FUNCTION public.current_staff_role() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT staff_role FROM public.staff_members WHERE user_id = auth.uid() AND is_active
$$;

CREATE FUNCTION public.is_super_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.staff_members WHERE user_id = auth.uid() AND is_active AND staff_role = 'super_admin')
$$;

REVOKE EXECUTE ON FUNCTION public.current_staff_role() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_super_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_staff_role() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated, service_role;

-- ───────────── Policies ─────────────
CREATE POLICY staff_members_select ON public.staff_members FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_super_admin()));
CREATE POLICY staff_assignments_select ON public.staff_assignments FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_super_admin()));
CREATE POLICY platform_settings_select ON public.platform_settings FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)) OR (SELECT public.current_staff_role()) IS NOT NULL);
CREATE POLICY activity_log_select ON public.activity_log FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()));

-- Wallet rules (minimum balance, UPI, demo payments) are Super Admin only.
DROP POLICY wallet_settings_update_admin ON public.wallet_settings;
CREATE POLICY wallet_settings_update_super_admin ON public.wallet_settings FOR UPDATE TO authenticated
  USING ((SELECT public.is_super_admin())) WITH CHECK ((SELECT public.is_super_admin()));

-- ───────────── Activity Record ─────────────
CREATE FUNCTION public.write_activity(p_section text, p_action text, p_table text, p_entity_id text, p_label text, p_details jsonb, p_amount numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_role text;
  v_name text;
BEGIN
  IF v_actor IS NULL THEN RETURN; END IF;
  SELECT staff_role INTO v_role FROM staff_members WHERE user_id = v_actor AND is_active;
  IF v_role IS NULL THEN
    IF has_role(v_actor, 'admin'::app_role) THEN v_role := 'admin'; ELSE RETURN; END IF;
  END IF;
  SELECT COALESCE(NULLIF(btrim(full_name), ''), phone, email) INTO v_name FROM profiles WHERE user_id = v_actor;
  INSERT INTO activity_log (actor_id, actor_name, actor_role, section, action, entity_table, entity_id, entity_label, details, amount)
  VALUES (v_actor, v_name, v_role, p_section, p_action, p_table, p_entity_id, p_label, COALESCE(p_details, '{}'::jsonb), p_amount);
END $$;

-- Generic trigger. Arguments: section, label ("col:x" | "profile:x" | "provider:x" | "booking:x" | "const:text"), watched columns (comma separated).
CREATE FUNCTION public.record_activity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_row jsonb;
  v_old jsonb;
  v_cols text[] := string_to_array(TG_ARGV[2], ',');
  v_kind text := split_part(TG_ARGV[1], ':', 1);
  v_ref text := substr(TG_ARGV[1], length(split_part(TG_ARGV[1], ':', 1)) + 2);
  v_col text;
  v_changes jsonb := '{}'::jsonb;
  v_label text;
  v_amount numeric;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'DELETE' THEN v_row := to_jsonb(OLD); ELSE v_row := to_jsonb(NEW); END IF;

  IF TG_OP = 'UPDATE' THEN
    v_old := to_jsonb(OLD);
    FOREACH v_col IN ARRAY v_cols LOOP
      IF (v_row -> v_col) IS DISTINCT FROM (v_old -> v_col) THEN
        v_changes := v_changes || jsonb_build_object(v_col, jsonb_build_object('from', v_old -> v_col, 'to', v_row -> v_col));
      END IF;
    END LOOP;
    IF v_changes = '{}'::jsonb THEN RETURN NULL; END IF;
  ELSE
    FOREACH v_col IN ARRAY v_cols LOOP
      v_changes := v_changes || jsonb_build_object(v_col, jsonb_build_object('to', v_row -> v_col));
    END LOOP;
  END IF;

  IF v_kind = 'const' THEN v_label := v_ref;
  ELSIF v_kind = 'col' THEN v_label := v_row ->> v_ref;
  ELSIF v_kind = 'profile' THEN
    SELECT COALESCE(NULLIF(btrim(full_name), ''), phone, email) INTO v_label FROM profiles WHERE user_id = (v_row ->> v_ref)::uuid;
  ELSIF v_kind = 'provider' THEN
    SELECT business_name INTO v_label FROM service_providers WHERE id = (v_row ->> v_ref)::uuid;
  ELSIF v_kind = 'booking' THEN
    SELECT booking_reference INTO v_label FROM bookings WHERE id = (v_row ->> v_ref)::uuid;
  END IF;

  v_amount := COALESCE((v_row ->> 'amount')::numeric, (v_row ->> 'credit_amount')::numeric + (v_row ->> 'bank_amount')::numeric);

  PERFORM write_activity(TG_ARGV[0], lower(TG_OP), TG_TABLE_NAME,
    COALESCE(v_row ->> 'id', v_row ->> 'provider_id', v_row ->> 'user_id'), v_label, v_changes, v_amount);
  RETURN NULL;
END $$;

REVOKE EXECUTE ON FUNCTION public.write_activity(text, text, text, text, text, jsonb, numeric) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_activity() FROM public, anon, authenticated;

CREATE TRIGGER activity_platform_settings AFTER UPDATE ON public.platform_settings FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Settings', 'const:Large-amount limit', 'large_amount_limit');
CREATE TRIGGER activity_wallet_settings AFTER UPDATE ON public.wallet_settings FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Settings', 'const:Wallet rules', 'min_balance,default_commission,recharge_upi_id,recharge_payee_name,demo_payments_enabled');
CREATE TRIGGER activity_user_roles AFTER INSERT OR DELETE ON public.user_roles FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Users', 'profile:user_id', 'role');
CREATE TRIGGER activity_service_providers AFTER UPDATE ON public.service_providers FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Providers', 'col:business_name', 'status');
CREATE TRIGGER activity_provider_kyc AFTER UPDATE ON public.provider_kyc_documents FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Providers', 'profile:user_id', 'status');
CREATE TRIGGER activity_payout_accounts AFTER UPDATE ON public.provider_payout_accounts FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Providers', 'provider:provider_id', 'status');
CREATE TRIGGER activity_provider_wallets AFTER UPDATE ON public.provider_wallets FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Wallets', 'provider:provider_id', 'min_balance_override,status');
CREATE TRIGGER activity_bookings AFTER UPDATE ON public.bookings FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Bookings', 'col:booking_reference', 'status,provider_id,booking_date,booking_time,total_amount,advance_amount,commission_amount,commission_status,payment_status');
CREATE TRIGGER activity_wallet_ledger AFTER INSERT ON public.wallet_ledger FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Wallets', 'provider:provider_id', 'entry_type,amount,reference,notes');
CREATE TRIGGER activity_customer_wallet_ledger AFTER INSERT ON public.customer_wallet_ledger FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Customer Credit', 'profile:user_id', 'entry_type,amount,reference,notes');
CREATE TRIGGER activity_recharge_requests AFTER UPDATE ON public.wallet_recharge_requests FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Wallets', 'provider:provider_id', 'status,admin_notes');
CREATE TRIGGER activity_payout_requests AFTER UPDATE ON public.wallet_payout_requests FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Payouts', 'provider:provider_id', 'status,reference,admin_notes');
CREATE TRIGGER activity_booking_refunds AFTER UPDATE ON public.booking_refunds FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Refunds', 'booking:booking_id', 'status,reference,admin_notes');
CREATE TRIGGER activity_reschedules AFTER UPDATE ON public.booking_reschedule_requests FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Bookings', 'booking:booking_id', 'status,admin_notes');
CREATE TRIGGER activity_services AFTER INSERT OR UPDATE OR DELETE ON public.services FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Services', 'col:title', 'is_active,price_range,category_id');
CREATE TRIGGER activity_service_categories AFTER INSERT OR UPDATE OR DELETE ON public.service_categories FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Services', 'col:title', 'is_active');
CREATE TRIGGER activity_service_cities AFTER INSERT OR UPDATE ON public.service_cities FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Services', 'col:name', 'is_active');
CREATE TRIGGER activity_service_charges AFTER INSERT OR UPDATE OR DELETE ON public.service_category_charges FOR EACH ROW
  EXECUTE FUNCTION public.record_activity('Service Charges', 'const:Booking charge', 'booking_charge,is_active');

-- ───────────── Admin access follows the staff list ─────────────
CREATE FUNCTION public.sync_staff_admin_role() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END;
BEGIN
  IF TG_OP <> 'DELETE' AND NEW.is_active AND NEW.staff_role IN ('super_admin', 'admin') THEN
    INSERT INTO user_roles (user_id, role) VALUES (v_user, 'admin') ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    DELETE FROM user_roles WHERE user_id = v_user AND role = 'admin';
    IF NOT EXISTS (SELECT 1 FROM user_roles WHERE user_id = v_user) THEN
      INSERT INTO user_roles (user_id, role) VALUES (v_user, 'customer') ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.sync_staff_admin_role() FROM public, anon, authenticated;
CREATE TRIGGER staff_members_sync_admin AFTER INSERT OR UPDATE OR DELETE ON public.staff_members
  FOR EACH ROW EXECUTE FUNCTION public.sync_staff_admin_role();
CREATE TRIGGER staff_members_updated_at BEFORE UPDATE ON public.staff_members
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER platform_settings_updated_at BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Admin rows in user_roles can only be written by the staff trigger above, never directly by a signed-in user.
CREATE FUNCTION public.guard_admin_role_rows() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND pg_trigger_depth() <= 1
     AND ((TG_OP <> 'INSERT' AND OLD.role = 'admin') OR (TG_OP <> 'DELETE' AND NEW.role = 'admin')) THEN
    RAISE EXCEPTION 'Admin access is managed from Settings > Staff by the Super Admin';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER user_roles_guard_admin BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.guard_admin_role_rows();

-- ───────────── Super Admin actions ─────────────
CREATE FUNCTION public.staff_save_member(p_user_id uuid, p_role text, p_active boolean, p_notes text, p_assignments jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_old staff_members%ROWTYPE;
  v_existed boolean;
  v_item jsonb;
  v_city uuid;
  v_state text;
  v_category uuid;
  v_count integer := 0;
  v_areas text;
  v_label text;
BEGIN
  IF NOT is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can manage staff'; END IF;
  IF p_role IS NULL OR p_role NOT IN ('super_admin','admin','operations_manager','finance_manager','support_manager','state_manager','city_manager') THEN
    RAISE EXCEPTION 'Unknown staff role';
  END IF;
  SELECT COALESCE(NULLIF(btrim(full_name), ''), phone, email) INTO v_label FROM profiles WHERE user_id = p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'This person does not have an account yet'; END IF;

  SELECT * INTO v_old FROM staff_members WHERE user_id = p_user_id FOR UPDATE;
  v_existed := FOUND;
  IF v_existed AND v_old.staff_role = 'super_admin' AND v_old.is_active
     AND (p_role <> 'super_admin' OR NOT COALESCE(p_active, true))
     AND NOT EXISTS (SELECT 1 FROM staff_members WHERE staff_role = 'super_admin' AND is_active AND user_id <> p_user_id) THEN
    RAISE EXCEPTION 'At least one active Super Admin is required';
  END IF;

  INSERT INTO staff_members (user_id, staff_role, is_active, notes, added_by)
  VALUES (p_user_id, p_role, COALESCE(p_active, true), NULLIF(btrim(p_notes), ''), auth.uid())
  ON CONFLICT (user_id) DO UPDATE
    SET staff_role = EXCLUDED.staff_role, is_active = EXCLUDED.is_active, notes = EXCLUDED.notes;

  DELETE FROM staff_assignments WHERE user_id = p_user_id;
  IF p_role IN ('state_manager', 'city_manager') THEN
    FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_assignments, '[]'::jsonb)) LOOP
      v_city := NULLIF(v_item ->> 'city_id', '')::uuid;
      v_state := NULLIF(btrim(v_item ->> 'state'), '');
      v_category := NULLIF(v_item ->> 'category_id', '')::uuid;
      IF p_role = 'city_manager' AND v_city IS NULL THEN RAISE EXCEPTION 'A City Manager needs a city'; END IF;
      IF v_city IS NULL AND v_state IS NULL THEN RAISE EXCEPTION 'Choose a city or a state'; END IF;
      IF v_city IS NOT NULL THEN v_state := NULL; END IF;
      INSERT INTO staff_assignments (user_id, city_id, state, category_id)
      VALUES (p_user_id, v_city, v_state, v_category) ON CONFLICT DO NOTHING;
      v_count := v_count + 1;
    END LOOP;
    IF v_count = 0 THEN RAISE EXCEPTION 'Choose at least one city or state for this role'; END IF;
  END IF;

  SELECT string_agg(COALESCE(c.name, a.state) || ' - ' || COALESCE(sc.title, 'All categories'), ', ' ORDER BY COALESCE(c.name, a.state))
    INTO v_areas
  FROM staff_assignments a
  LEFT JOIN service_cities c ON c.id = a.city_id
  LEFT JOIN service_categories sc ON sc.id = a.category_id
  WHERE a.user_id = p_user_id;

  PERFORM write_activity('Staff', CASE WHEN v_existed THEN 'update' ELSE 'insert' END, 'staff_members', p_user_id::text, v_label,
    jsonb_build_object(
      'staff_role', jsonb_build_object('from', CASE WHEN v_existed THEN v_old.staff_role END, 'to', p_role),
      'is_active', jsonb_build_object('from', CASE WHEN v_existed THEN v_old.is_active END, 'to', COALESCE(p_active, true)),
      'areas', jsonb_build_object('to', COALESCE(v_areas, 'All India'))
    ), NULL);
  RETURN true;
END $$;

CREATE FUNCTION public.staff_remove_member(p_user_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_old staff_members%ROWTYPE;
  v_label text;
BEGIN
  IF NOT is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can manage staff'; END IF;
  SELECT * INTO v_old FROM staff_members WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF v_old.staff_role = 'super_admin' AND v_old.is_active
     AND NOT EXISTS (SELECT 1 FROM staff_members WHERE staff_role = 'super_admin' AND is_active AND user_id <> p_user_id) THEN
    RAISE EXCEPTION 'At least one active Super Admin is required';
  END IF;
  SELECT COALESCE(NULLIF(btrim(full_name), ''), phone, email) INTO v_label FROM profiles WHERE user_id = p_user_id;
  DELETE FROM staff_members WHERE user_id = p_user_id;
  PERFORM write_activity('Staff', 'delete', 'staff_members', p_user_id::text, v_label,
    jsonb_build_object('staff_role', jsonb_build_object('to', v_old.staff_role)), NULL);
  RETURN true;
END $$;

CREATE FUNCTION public.staff_directory()
RETURNS TABLE(user_id uuid, full_name text, phone text, email text, staff_role text, is_active boolean, notes text, created_at timestamptz, assignments jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can see the staff list'; END IF;
  RETURN QUERY
  SELECT s.user_id, p.full_name, p.phone, p.email, s.staff_role, s.is_active, s.notes, s.created_at,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object('city_id', a.city_id, 'city_name', c.name, 'state', a.state,
                                          'category_id', a.category_id, 'category_title', sc.title) ORDER BY c.name, a.state)
      FROM staff_assignments a
      LEFT JOIN service_cities c ON c.id = a.city_id
      LEFT JOIN service_categories sc ON sc.id = a.category_id
      WHERE a.user_id = s.user_id), '[]'::jsonb)
  FROM staff_members s LEFT JOIN profiles p ON p.user_id = s.user_id
  ORDER BY s.created_at, s.user_id;
END $$;

CREATE FUNCTION public.staff_find_users(p_search text)
RETURNS TABLE(user_id uuid, full_name text, phone text, email text, staff_role text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_s text := btrim(COALESCE(p_search, ''));
BEGIN
  IF NOT is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can manage staff'; END IF;
  IF length(v_s) < 3 THEN RETURN; END IF;
  RETURN QUERY
  SELECT p.user_id, p.full_name, p.phone, p.email, s.staff_role
  FROM profiles p LEFT JOIN staff_members s ON s.user_id = p.user_id
  WHERE p.full_name ILIKE '%' || v_s || '%' OR p.phone ILIKE '%' || v_s || '%' OR p.email ILIKE '%' || v_s || '%'
  ORDER BY p.full_name NULLS LAST, p.user_id
  LIMIT 10;
END $$;

CREATE FUNCTION public.set_large_amount_limit(p_amount numeric)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT is_super_admin() THEN RAISE EXCEPTION 'Only the Super Admin can change this limit'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Enter an amount above zero'; END IF;
  UPDATE platform_settings SET large_amount_limit = p_amount, updated_by = auth.uid() WHERE id;
  RETURN true;
END $$;

REVOKE EXECUTE ON FUNCTION public.staff_save_member(uuid, text, boolean, text, jsonb) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_remove_member(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_directory() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_find_users(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.set_large_amount_limit(numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_save_member(uuid, text, boolean, text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_remove_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_directory() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.staff_find_users(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_large_amount_limit(numeric) TO authenticated, service_role;
