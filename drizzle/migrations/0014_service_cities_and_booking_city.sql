CREATE TABLE public.service_cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  state text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT service_cities_name_not_blank CHECK (btrim(name) <> ''),
  CONSTRAINT service_cities_state_not_blank CHECK (btrim(state) <> '')
);
CREATE UNIQUE INDEX service_cities_name_key ON public.service_cities (lower(btrim(name)));

GRANT SELECT ON public.service_cities TO anon;
GRANT SELECT, INSERT, UPDATE ON public.service_cities TO authenticated;
GRANT ALL ON public.service_cities TO service_role;

ALTER TABLE public.service_cities ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_cities_select_anon ON public.service_cities
  FOR SELECT TO anon USING (is_active);
CREATE POLICY service_cities_select_auth ON public.service_cities
  FOR SELECT TO authenticated
  USING (is_active OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY service_cities_insert_admin ON public.service_cities
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY service_cities_update_admin ON public.service_cities
  FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER update_service_cities_updated_at
  BEFORE UPDATE ON public.service_cities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.service_cities (name, state, display_order) VALUES ('Lucknow', 'Uttar Pradesh', 1);

ALTER TABLE public.bookings
  ADD COLUMN city text,
  ADD COLUMN state text,
  ADD COLUMN postal_code text,
  ADD COLUMN city_id uuid REFERENCES public.service_cities(id) ON DELETE SET NULL;
CREATE INDEX bookings_city_id_idx ON public.bookings (city_id);

CREATE OR REPLACE FUNCTION public.set_booking_city()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- After a booking exists, only the admin (or the system) may move it to another city.
  IF TG_OP = 'UPDATE' AND auth.uid() IS NOT NULL
     AND NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    NEW.city := OLD.city;
    NEW.state := OLD.state;
    NEW.postal_code := OLD.postal_code;
    NEW.city_id := OLD.city_id;
    RETURN NEW;
  END IF;

  NEW.city := nullif(btrim(NEW.city), '');
  NEW.state := nullif(btrim(NEW.state), '');
  NEW.postal_code := nullif(btrim(NEW.postal_code), '');

  IF TG_OP = 'UPDATE' AND NEW.city IS NOT DISTINCT FROM OLD.city AND OLD.city_id IS NOT NULL THEN
    NEW.city_id := OLD.city_id;
    RETURN NEW;
  END IF;

  NEW.city_id := (
    SELECT c.id FROM public.service_cities c
    WHERE lower(btrim(c.name)) = lower(NEW.city)
    LIMIT 1
  );
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_booking_city() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER set_booking_city
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_booking_city();

-- A newly added (or renamed) city picks up earlier bookings made under that name.
CREATE OR REPLACE FUNCTION public.link_bookings_to_city()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  UPDATE public.bookings
  SET city_id = NEW.id
  WHERE city_id IS NULL AND lower(btrim(city)) = lower(btrim(NEW.name));
  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.link_bookings_to_city() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER link_bookings_to_city
  AFTER INSERT OR UPDATE OF name ON public.service_cities
  FOR EACH ROW EXECUTE FUNCTION public.link_bookings_to_city();