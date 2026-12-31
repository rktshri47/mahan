CREATE TABLE public.service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  note text,
  theme text NOT NULL DEFAULT 'neutral',
  icon text NOT NULL DEFAULT 'Sparkles',
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.service_categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_categories TO authenticated;
GRANT ALL ON public.service_categories TO service_role;

ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_categories_select_anon ON public.service_categories
  FOR SELECT TO anon USING (true);
CREATE POLICY service_categories_select_auth ON public.service_categories
  FOR SELECT TO authenticated USING (true);
CREATE POLICY service_categories_insert_admin ON public.service_categories
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY service_categories_update_admin ON public.service_categories
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY service_categories_delete_admin ON public.service_categories
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER update_service_categories_updated_at
  BEFORE UPDATE ON public.service_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.service_categories (id, slug, title, description, note, theme, icon, display_order, is_featured) VALUES
  ('c0000000-0000-4000-8000-000000000001', 'vedic-family-rituals', 'Vedic & Family Rituals', 'From pooja to family occasions, we handle it all.', 'One trusted partner for your complete pooja experience.', 'saffron', 'Flame', 1, true),
  ('c0000000-0000-4000-8000-000000000002', 'vastu-home-spaces', 'Vastu & Home Spaces', 'Begin with Vastu and create a space that feels right.', 'Guidance that helps your home feel balanced and cared for.', 'green', 'Compass', 2, true),
  ('c0000000-0000-4000-8000-000000000003', 'family-functions-events', 'Family Functions & Events', 'End-to-end help for the occasions that matter.', 'Planning, setup and memories handled in one place.', 'blue', 'PartyPopper', 3, true),
  ('c0000000-0000-4000-8000-000000000004', 'home-care-maintenance', 'Home Care & Maintenance', 'Cleaning, repairs and upkeep for your home.', NULL, 'neutral', 'Wrench', 4, false),
  ('c0000000-0000-4000-8000-000000000005', 'everyday-support', 'Everyday & Support Services', 'Helpful services for you and your family.', NULL, 'neutral', 'HeartHandshake', 5, false);

ALTER TABLE public.services
  ADD COLUMN category_id uuid REFERENCES public.service_categories(id) ON DELETE SET NULL,
  ADD COLUMN display_order integer NOT NULL DEFAULT 0,
  ADD COLUMN tagline text;

CREATE INDEX services_category_id_idx ON public.services (category_id, display_order);

UPDATE public.services s SET category_id = v.category_id::uuid, display_order = v.ord, tagline = v.tagline
FROM (VALUES
  ('pooja-services',          'c0000000-0000-4000-8000-000000000001', 1, 'Pandit and samagri for every pooja and havan'),
  ('e-visarjan-services',     'c0000000-0000-4000-8000-000000000001', 2, 'Respectful visarjan and closing rites'),
  ('astro-services',          'c0000000-0000-4000-8000-000000000001', 3, 'Kundli matching, muhurat and guidance'),
  ('mangal-bhandara',         'c0000000-0000-4000-8000-000000000001', 4, 'Bhandara and prasad for your gathering'),
  ('vastu-consultancy',       'c0000000-0000-4000-8000-000000000002', 1, 'Guidance for your home or workplace'),
  ('solar-consultancy',       'c0000000-0000-4000-8000-000000000002', 2, 'Solar advice and installation support'),
  ('event-management',        'c0000000-0000-4000-8000-000000000003', 1, 'End-to-end coordination for your occasion'),
  ('photography-videography', 'c0000000-0000-4000-8000-000000000003', 2, 'Photos and films of your special day'),
  ('rental-services',         'c0000000-0000-4000-8000-000000000003', 3, 'Furniture and equipment on rent'),
  ('House Cleaning',          'c0000000-0000-4000-8000-000000000004', 1, 'Deep cleaning and regular upkeep'),
  ('pest-control',            'c0000000-0000-4000-8000-000000000004', 2, 'Pest and termite treatment'),
  ('home-security',           'c0000000-0000-4000-8000-000000000004', 3, 'CCTV, smart locks and alarms'),
  ('Painting',                'c0000000-0000-4000-8000-000000000004', 4, 'Interior and exterior painting'),
  ('packers-movers',          'c0000000-0000-4000-8000-000000000004', 5, 'Packing and moving, local or intercity'),
  ('Electrical',              'c0000000-0000-4000-8000-000000000004', 6, 'Safe installations and repairs'),
  ('Plumbing',                'c0000000-0000-4000-8000-000000000004', 7, 'Water and pipe repairs'),
  ('AC Repair',               'c0000000-0000-4000-8000-000000000004', 8, 'AC repair and servicing'),
  ('nursing-support',         'c0000000-0000-4000-8000-000000000005', 1, 'Nursing care at home'),
  ('legal-services',          'c0000000-0000-4000-8000-000000000005', 2, 'Legal advice and documentation'),
  ('tutoring-services',       'c0000000-0000-4000-8000-000000000005', 3, 'Home and online tutoring'),
  ('Beauty Services',         'c0000000-0000-4000-8000-000000000005', 4, 'Salon services at your doorstep'),
  ('Car Care',                'c0000000-0000-4000-8000-000000000005', 5, 'Car cleaning and detailing'),
  ('Tech Support',            'c0000000-0000-4000-8000-000000000005', 6, 'Computer and device repair')
) AS v(name, category_id, ord, tagline)
WHERE s.name = v.name;