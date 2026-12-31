CREATE OR REPLACE FUNCTION public.admin_set_wallet_rules(p_provider_id uuid, p_min_balance_override numeric DEFAULT NULL, p_frozen boolean DEFAULT false)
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