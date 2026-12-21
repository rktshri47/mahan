ALTER POLICY provider_availability_select_auth ON public.provider_availability
  USING (
    provider_id IN (
      SELECT sp.id FROM public.service_providers sp
      WHERE sp.status = 'approved' OR sp.user_id = (SELECT auth.uid())
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

ALTER POLICY provider_service_areas_select_auth ON public.provider_service_areas
  USING (
    provider_id IN (
      SELECT sp.id FROM public.service_providers sp
      WHERE sp.status = 'approved' OR sp.user_id = (SELECT auth.uid())
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );