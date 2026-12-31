CREATE TABLE public.provider_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  recommendation text NOT NULL CHECK (recommendation IN ('approve','reject')),
  note text,
  recommended_by uuid NOT NULL,
  recommender_name text,
  recommender_role text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','approved','rejected','closed')),
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX provider_recommendations_one_open ON public.provider_recommendations (provider_id) WHERE status = 'open';
CREATE INDEX provider_recommendations_provider_idx ON public.provider_recommendations (provider_id, created_at DESC);

GRANT SELECT ON public.provider_recommendations TO authenticated;
GRANT ALL ON public.provider_recommendations TO service_role;
ALTER TABLE public.provider_recommendations ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.staff_can(p_cap text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN false
    WHEN public.has_role(auth.uid(), 'admin'::public.app_role) THEN true
    ELSE COALESCE((
      SELECT CASE s.staff_role
        WHEN 'operations_manager' THEN p_cap IN ('bookings_view','bookings_assign','bookings_pricing','bookings_change','providers_view','providers_review','kyc_view')
        WHEN 'finance_manager' THEN p_cap IN ('bookings_view','providers_view','finance')
        WHEN 'support_manager' THEN p_cap IN ('bookings_view','bookings_change','providers_view')
        WHEN 'state_manager' THEN p_cap IN ('bookings_view','bookings_assign','bookings_pricing','bookings_change','providers_view','providers_recommend','kyc_view')
        WHEN 'city_manager' THEN p_cap IN ('bookings_view','bookings_assign','bookings_change','providers_view','providers_recommend','kyc_view')
        ELSE false
      END
      FROM public.staff_members s WHERE s.user_id = auth.uid() AND s.is_active), false)
  END
$function$;

CREATE POLICY provider_recommendations_select_staff ON public.provider_recommendations
  FOR SELECT TO authenticated
  USING (
    (SELECT public.staff_can('providers_review'))
    OR ((SELECT public.staff_can('providers_recommend')) AND EXISTS (
      SELECT 1 FROM public.service_providers sp
      WHERE sp.id = provider_recommendations.provider_id AND public.staff_sees_provider(sp.id, sp.city, sp.state)))
  );

CREATE TRIGGER update_provider_recommendations_updated_at BEFORE UPDATE ON public.provider_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER activity_provider_recommendations AFTER INSERT OR UPDATE ON public.provider_recommendations
  FOR EACH ROW EXECUTE FUNCTION public.record_activity('Providers', 'provider:provider_id', 'recommendation,note');

CREATE OR REPLACE FUNCTION public.staff_recommend_provider(p_provider_id uuid, p_recommendation text, p_note text DEFAULT NULL)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  p public.service_providers;
  v_id uuid;
  v_name text;
  v_role text;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
BEGIN
  IF NOT public.staff_can('providers_recommend') THEN
    RAISE EXCEPTION 'Only a City or State Manager can recommend a provider';
  END IF;
  IF p_recommendation NOT IN ('approve','reject') THEN
    RAISE EXCEPTION 'Choose to recommend approval or rejection';
  END IF;
  IF p_recommendation = 'reject' AND length(coalesce(v_note, '')) < 3 THEN
    RAISE EXCEPTION 'Give a reason for recommending rejection';
  END IF;
  SELECT * INTO p FROM public.service_providers WHERE id = p_provider_id FOR UPDATE;
  IF NOT FOUND OR NOT public.staff_sees_provider(p.id, p.city, p.state) THEN
    RAISE EXCEPTION 'This provider is not in your area';
  END IF;
  IF p.status <> 'pending' THEN
    RAISE EXCEPTION 'Only a pending application can be recommended';
  END IF;
  IF p_recommendation = 'approve' AND (length(trim(p.business_name)) < 2 OR length(trim(p.contact_phone)) < 10
      OR p.contact_email ILIKE '%@phone.mangalhands.temp'
      OR p.contact_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
      OR coalesce(p.city, '') = '' OR p.latitude IS NULL OR p.longitude IS NULL
      OR coalesce(p.profile_photo_url, '') = ''
      OR NOT EXISTS (SELECT 1 FROM public.provider_services ps JOIN public.services s ON s.id = ps.service_id
                     WHERE ps.provider_id = p.id AND ps.is_active AND s.is_active)) THEN
    RAISE EXCEPTION 'Complete contact, photo, location and at least one active service before recommending approval. KYC is optional.';
  END IF;

  SELECT staff_role INTO v_role FROM public.staff_members WHERE user_id = auth.uid() AND is_active;
  SELECT COALESCE(NULLIF(btrim(full_name), ''), phone, email) INTO v_name FROM public.profiles WHERE user_id = auth.uid();

  INSERT INTO public.provider_recommendations (provider_id, recommendation, note, recommended_by, recommender_name, recommender_role)
  VALUES (p.id, p_recommendation, v_note, auth.uid(), v_name, coalesce(v_role, 'admin'))
  ON CONFLICT (provider_id) WHERE status = 'open'
  DO UPDATE SET recommendation = EXCLUDED.recommendation, note = EXCLUDED.note, recommended_by = EXCLUDED.recommended_by,
                recommender_name = EXCLUDED.recommender_name, recommender_role = EXCLUDED.recommender_role
  RETURNING id INTO v_id;
  RETURN v_id;
END $function$;

REVOKE ALL ON FUNCTION public.staff_recommend_provider(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_recommend_provider(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.close_provider_recommendation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.status = 'pending' AND NEW.status <> 'pending' THEN
    UPDATE public.provider_recommendations
    SET status = CASE NEW.status WHEN 'approved' THEN 'approved' WHEN 'rejected' THEN 'rejected' ELSE 'closed' END,
        decided_by = auth.uid(), decided_at = now()
    WHERE provider_id = NEW.id AND status = 'open';
  END IF;
  RETURN NULL;
END $function$;

REVOKE ALL ON FUNCTION public.close_provider_recommendation() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER provider_recommendation_close AFTER UPDATE OF status ON public.service_providers
  FOR EACH ROW EXECUTE FUNCTION public.close_provider_recommendation();