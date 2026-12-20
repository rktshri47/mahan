-- Mangal Seva: schema migrated from the original project

CREATE TYPE public.app_role AS ENUM (
    'customer',
    'provider',
    'admin'
);

CREATE TYPE public.membership_plan AS ENUM (
    'monthly',
    'annual'
);

CREATE TYPE public.membership_status AS ENUM (
    'active',
    'expired',
    'cancelled'
);

CREATE TABLE public.services (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    icon text NOT NULL,
    price_range text NOT NULL,
    is_popular boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);

CREATE TABLE public.sub_services (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    service_id uuid NOT NULL,
    name text NOT NULL,
    description text NOT NULL,
    estimated_time text NOT NULL,
    price_range text NOT NULL,
    is_popular boolean DEFAULT false,
    is_emergency boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_active boolean DEFAULT true NOT NULL
);

CREATE VIEW public.available_sub_services AS
 SELECT ss.id,
    ss.service_id,
    ss.name,
    ss.description,
    ss.estimated_time,
    ss.price_range,
    ss.is_popular,
    ss.is_emergency,
    ss.created_at,
    ss.updated_at,
    ss.is_active,
    s.name AS service_name,
    s.title AS service_title,
    s.is_active AS service_is_active
   FROM (public.sub_services ss
     JOIN public.services s ON ((ss.service_id = s.id)))
  WHERE ((ss.is_active = true) AND (s.is_active = true));

CREATE TABLE public.blog_categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.blog_post_categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid NOT NULL,
    category_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.blog_post_tags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid NOT NULL,
    tag_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.blog_posts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    slug text NOT NULL,
    content text NOT NULL,
    excerpt text,
    author_id uuid NOT NULL,
    featured_image text,
    status text DEFAULT 'draft'::text NOT NULL,
    published_at timestamp with time zone,
    meta_description text,
    meta_keywords text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT blog_posts_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text])))
);

CREATE TABLE public.blog_tags (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.booking_advance_payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    booking_id uuid NOT NULL,
    amount numeric(10,2) NOT NULL,
    payment_method text DEFAULT 'online'::text NOT NULL,
    payment_status text DEFAULT 'pending'::text NOT NULL,
    transaction_id text,
    stripe_payment_intent_id text,
    requested_at timestamp with time zone DEFAULT now() NOT NULL,
    paid_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.booking_bills (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    booking_id uuid NOT NULL,
    bill_number text NOT NULL,
    base_amount numeric(10,2) NOT NULL,
    additional_charges numeric(10,2) DEFAULT 0.00,
    additional_charges_description text,
    admin_discount numeric(10,2) DEFAULT 0.00,
    pro_member_discount numeric(10,2) DEFAULT 0.00,
    advance_paid numeric(10,2) DEFAULT 0.00,
    final_amount numeric(10,2) NOT NULL,
    balance_due numeric(10,2) NOT NULL,
    tax_amount numeric(10,2) DEFAULT 0.00,
    tax_percentage numeric(5,2) DEFAULT 0.00,
    bill_notes text,
    generated_by uuid,
    generated_at timestamp with time zone DEFAULT now() NOT NULL,
    pdf_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.booking_price_negotiations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    booking_id uuid NOT NULL,
    admin_user_id uuid,
    proposed_amount numeric(10,2) NOT NULL,
    admin_notes text,
    discount_amount numeric(10,2) DEFAULT 0.00,
    additional_charges numeric(10,2) DEFAULT 0.00,
    additional_charges_description text,
    customer_confirmed boolean DEFAULT false,
    customer_confirmed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.booking_status_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    booking_id uuid NOT NULL,
    status text NOT NULL,
    changed_by uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.bookings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    booking_reference text DEFAULT ((('BK'::text || (EXTRACT(epoch FROM now()))::text) || '-'::text) || substr((gen_random_uuid())::text, 1, 8)) NOT NULL,
    customer_name text NOT NULL,
    customer_phone text NOT NULL,
    customer_email text NOT NULL,
    service_type text NOT NULL,
    booking_date date NOT NULL,
    booking_time text NOT NULL,
    address text NOT NULL,
    special_requirements text,
    status text DEFAULT 'submitted'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    service_id uuid,
    sub_service_id uuid,
    provider_id uuid,
    assigned_at timestamp with time zone,
    assigned_by uuid,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    completion_notes text,
    completion_photos jsonb DEFAULT '[]'::jsonb,
    customer_rating integer,
    customer_review text,
    total_amount numeric(10,2),
    payment_status text DEFAULT 'pending'::text,
    payment_method text DEFAULT 'cash_on_delivery'::text,
    payment_confirmed_at timestamp with time zone,
    payment_confirmed_by uuid,
    booking_charge numeric(10,2) DEFAULT 0.00,
    booking_charge_status text DEFAULT 'pending'::text,
    agreed_amount numeric(10,2),
    advance_amount numeric(10,2) DEFAULT 0.00,
    advance_paid_at timestamp with time zone,
    final_amount_due numeric(10,2),
    admin_price_notes text,
    price_negotiation_completed boolean DEFAULT false,
    price_negotiation_completed_at timestamp with time zone,
    bill_generated_at timestamp with time zone,
    admin_discount_amount numeric(10,2) DEFAULT 0.00,
    is_pro_member boolean DEFAULT false,
    CONSTRAINT bookings_customer_rating_check CHECK (((customer_rating >= 1) AND (customer_rating <= 5))),
    CONSTRAINT bookings_status_check CHECK ((status = ANY (ARRAY['submitted'::text, 'assigned'::text, 'accepted'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text]))),
    CONSTRAINT check_customer_rating CHECK (((customer_rating IS NULL) OR ((customer_rating >= 1) AND (customer_rating <= 5))))
);

CREATE TABLE public.payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    booking_id uuid NOT NULL,
    amount numeric(10,2) NOT NULL,
    payment_method text DEFAULT 'cash_on_delivery'::text NOT NULL,
    payment_status text DEFAULT 'pending'::text NOT NULL,
    transaction_id text,
    stripe_session_id text,
    paid_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.phone_verifications (
    phone text NOT NULL,
    code text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    full_name text,
    email text,
    phone text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    default_address_id uuid,
    phone_verified boolean DEFAULT false NOT NULL,
    phone_verification_code text,
    phone_verification_expires_at timestamp with time zone,
    phone_verification_attempts integer DEFAULT 0,
    phone_last_verification_attempt_at timestamp with time zone
);

CREATE TABLE public.provider_availability (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider_id uuid NOT NULL,
    day_of_week integer NOT NULL,
    start_time time without time zone NOT NULL,
    end_time time without time zone NOT NULL,
    is_available boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT provider_availability_day_of_week_check CHECK (((day_of_week >= 0) AND (day_of_week <= 6)))
);

CREATE TABLE public.provider_service_areas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider_id uuid NOT NULL,
    area_name text NOT NULL,
    area_type text DEFAULT 'city'::text NOT NULL,
    coordinates jsonb,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.provider_services (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider_id uuid NOT NULL,
    service_id uuid NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    custom_pricing text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.service_category_charges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    service_id uuid NOT NULL,
    booking_charge numeric(10,2) DEFAULT 0.00 NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.service_providers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    business_name text NOT NULL,
    contact_phone text NOT NULL,
    contact_email text NOT NULL,
    description text,
    experience_years integer DEFAULT 0,
    status text DEFAULT 'pending'::text NOT NULL,
    average_rating numeric(3,2) DEFAULT 0.00,
    total_reviews integer DEFAULT 0,
    documents jsonb DEFAULT '[]'::jsonb,
    verification_notes text,
    application_date timestamp with time zone DEFAULT now() NOT NULL,
    approved_date timestamp with time zone,
    approved_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    latitude numeric(10,8),
    longitude numeric(11,8),
    service_radius integer DEFAULT 10,
    service_areas_json jsonb DEFAULT '[]'::jsonb,
    city text,
    state text,
    postal_code text,
    profile_photo_url text,
    services_completed integer DEFAULT 0,
    specializations jsonb DEFAULT '[]'::jsonb,
    response_time_avg integer DEFAULT 60,
    badges jsonb DEFAULT '[]'::jsonb,
    address text,
    coordinates jsonb DEFAULT '{"lat": null, "lng": null}'::jsonb,
    CONSTRAINT service_providers_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'suspended'::text, 'rejected'::text])))
);

CREATE TABLE public.user_addresses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    address_text text NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    label text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    latitude numeric(10,8),
    longitude numeric(11,8),
    city text,
    state text,
    postal_code text
);

CREATE TABLE public.user_memberships (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    plan public.membership_plan NOT NULL,
    status public.membership_status DEFAULT 'active'::public.membership_status NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    cancelled_at timestamp with time zone,
    amount_paid numeric(10,2) NOT NULL,
    payment_method text,
    stripe_subscription_id text,
    auto_renew boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role DEFAULT 'customer'::public.app_role NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE ONLY public.blog_categories
    ADD CONSTRAINT blog_categories_name_key UNIQUE (name);

ALTER TABLE ONLY public.blog_categories
    ADD CONSTRAINT blog_categories_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.blog_categories
    ADD CONSTRAINT blog_categories_slug_key UNIQUE (slug);

ALTER TABLE ONLY public.blog_post_categories
    ADD CONSTRAINT blog_post_categories_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.blog_post_categories
    ADD CONSTRAINT blog_post_categories_post_id_category_id_key UNIQUE (post_id, category_id);

ALTER TABLE ONLY public.blog_post_tags
    ADD CONSTRAINT blog_post_tags_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.blog_post_tags
    ADD CONSTRAINT blog_post_tags_post_id_tag_id_key UNIQUE (post_id, tag_id);

ALTER TABLE ONLY public.blog_posts
    ADD CONSTRAINT blog_posts_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.blog_posts
    ADD CONSTRAINT blog_posts_slug_key UNIQUE (slug);

ALTER TABLE ONLY public.blog_tags
    ADD CONSTRAINT blog_tags_name_key UNIQUE (name);

ALTER TABLE ONLY public.blog_tags
    ADD CONSTRAINT blog_tags_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.blog_tags
    ADD CONSTRAINT blog_tags_slug_key UNIQUE (slug);

ALTER TABLE ONLY public.booking_advance_payments
    ADD CONSTRAINT booking_advance_payments_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.booking_bills
    ADD CONSTRAINT booking_bills_bill_number_key UNIQUE (bill_number);

ALTER TABLE ONLY public.booking_bills
    ADD CONSTRAINT booking_bills_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.booking_price_negotiations
    ADD CONSTRAINT booking_price_negotiations_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.booking_status_history
    ADD CONSTRAINT booking_status_history_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_booking_reference_key UNIQUE (booking_reference);

ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.phone_verifications
    ADD CONSTRAINT phone_verifications_pkey PRIMARY KEY (phone);

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);

ALTER TABLE ONLY public.provider_availability
    ADD CONSTRAINT provider_availability_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.provider_service_areas
    ADD CONSTRAINT provider_service_areas_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.provider_services
    ADD CONSTRAINT provider_services_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.provider_services
    ADD CONSTRAINT provider_services_provider_id_service_id_key UNIQUE (provider_id, service_id);

ALTER TABLE ONLY public.service_category_charges
    ADD CONSTRAINT service_category_charges_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.service_category_charges
    ADD CONSTRAINT service_category_charges_service_id_key UNIQUE (service_id);

ALTER TABLE ONLY public.service_providers
    ADD CONSTRAINT service_providers_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.service_providers
    ADD CONSTRAINT service_providers_user_id_key UNIQUE (user_id);

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.sub_services
    ADD CONSTRAINT sub_services_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.user_addresses
    ADD CONSTRAINT user_addresses_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.user_memberships
    ADD CONSTRAINT user_memberships_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);

CREATE INDEX idx_blog_categories_slug ON public.blog_categories USING btree (slug);

CREATE INDEX idx_blog_posts_author ON public.blog_posts USING btree (author_id);

CREATE INDEX idx_blog_posts_published_at ON public.blog_posts USING btree (published_at);

CREATE INDEX idx_blog_posts_slug ON public.blog_posts USING btree (slug);

CREATE INDEX idx_blog_posts_status ON public.blog_posts USING btree (status);

CREATE INDEX idx_blog_tags_slug ON public.blog_tags USING btree (slug);

CREATE INDEX idx_booking_advance_payments_booking_id ON public.booking_advance_payments USING btree (booking_id);

CREATE INDEX idx_booking_bills_booking_id ON public.booking_bills USING btree (booking_id);

CREATE INDEX idx_booking_price_negotiations_booking_id ON public.booking_price_negotiations USING btree (booking_id);

CREATE INDEX idx_bookings_booking_charge_status ON public.bookings USING btree (booking_charge_status);

CREATE INDEX idx_bookings_price_negotiation_completed ON public.bookings USING btree (price_negotiation_completed);

CREATE INDEX idx_bookings_provider_rating ON public.bookings USING btree (provider_id, customer_rating) WHERE (customer_rating IS NOT NULL);

CREATE INDEX idx_bookings_reference ON public.bookings USING btree (booking_reference);

CREATE INDEX idx_bookings_status ON public.bookings USING btree (status);

CREATE INDEX idx_bookings_user_id ON public.bookings USING btree (user_id);

CREATE INDEX idx_profiles_phone_verification ON public.profiles USING btree (user_id, phone_verification_expires_at) WHERE (phone_verification_code IS NOT NULL);

CREATE INDEX idx_provider_service_areas_active ON public.provider_service_areas USING btree (is_active) WHERE (is_active = true);

CREATE INDEX idx_provider_service_areas_provider ON public.provider_service_areas USING btree (provider_id);

CREATE INDEX idx_service_category_charges_service_id ON public.service_category_charges USING btree (service_id);

CREATE INDEX idx_service_providers_location ON public.service_providers USING btree (latitude, longitude) WHERE ((latitude IS NOT NULL) AND (longitude IS NOT NULL));

CREATE INDEX idx_service_providers_rating ON public.service_providers USING btree (average_rating DESC) WHERE (average_rating IS NOT NULL);

CREATE INDEX idx_services_is_active ON public.services USING btree (is_active);

CREATE INDEX idx_sub_services_is_active ON public.sub_services USING btree (is_active);

CREATE INDEX idx_sub_services_service_id_is_active ON public.sub_services USING btree (service_id, is_active);

CREATE INDEX idx_user_addresses_default ON public.user_addresses USING btree (user_id, is_default);

CREATE INDEX idx_user_addresses_location ON public.user_addresses USING btree (latitude, longitude) WHERE ((latitude IS NOT NULL) AND (longitude IS NOT NULL));

CREATE INDEX idx_user_addresses_user_id ON public.user_addresses USING btree (user_id);

CREATE INDEX idx_user_memberships_status ON public.user_memberships USING btree (status);

CREATE INDEX idx_user_memberships_user_id ON public.user_memberships USING btree (user_id);

CREATE UNIQUE INDEX services_name_unique ON public.services USING btree (name);

CREATE UNIQUE INDEX sub_services_service_id_name_unique ON public.sub_services USING btree (service_id, name);

ALTER TABLE ONLY public.bookings REPLICA IDENTITY FULL;

-- ============ Functions ============
CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE FUNCTION public.get_current_user_role() RETURNS public.app_role
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.user_roles
  WHERE user_id = auth.uid()
  ORDER BY CASE role WHEN 'admin' THEN 1 WHEN 'provider' THEN 2 WHEN 'customer' THEN 3 END
  LIMIT 1
$$;

-- A signed-in user may only ask about their own membership (admins about anyone).
CREATE FUNCTION public.is_user_pro_member(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (_user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
    AND EXISTS (
      SELECT 1 FROM public.user_memberships
      WHERE user_id = _user_id AND status = 'active' AND expires_at > now()
    )
$$;

CREATE FUNCTION public.generate_bill_number() RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN 'BILL-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(floor(random() * 10000)::text, 4, '0');
END;
$$;

-- The caller must be the provider they claim to be.
CREATE FUNCTION public.confirm_payment_and_complete_booking(booking_id uuid, provider_user_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  provider_record RECORD;
  booking_record RECORD;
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
  FROM bookings
  WHERE id = booking_id AND provider_id = provider_record.id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found or not assigned to this provider';
  END IF;

  IF booking_record.status != 'in_progress' THEN
    RAISE EXCEPTION 'Booking must be in progress to confirm payment and complete';
  END IF;

  UPDATE bookings
  SET payment_confirmed_at = now(),
      payment_confirmed_by = provider_record.id,
      payment_status = 'completed',
      status = 'completed',
      completed_at = now(),
      updated_at = now()
  WHERE id = booking_id;

  RETURN TRUE;
END;
$$;

CREATE FUNCTION public.update_provider_rating() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  new_avg numeric;
  review_count integer;
BEGIN
  IF NEW.customer_rating IS NOT NULL AND (OLD.customer_rating IS NULL OR OLD.customer_rating != NEW.customer_rating) THEN
    SELECT AVG(customer_rating::numeric), COUNT(*)
    INTO new_avg, review_count
    FROM bookings
    WHERE provider_id = NEW.provider_id AND customer_rating IS NOT NULL;

    UPDATE service_providers
    SET average_rating = ROUND(new_avg, 2), total_reviews = review_count, updated_at = now()
    WHERE id = NEW.provider_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name', NEW.email)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.handle_new_user_role() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.get_current_user_role() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.is_user_pro_member(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_user_pro_member(uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.generate_bill_number() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.generate_bill_number() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.confirm_payment_and_complete_booking(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.confirm_payment_and_complete_booking(uuid, uuid) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.update_provider_rating() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_role() FROM public, anon, authenticated;

-- ============ Triggers ============
CREATE TRIGGER update_blog_categories_updated_at BEFORE UPDATE ON public.blog_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_blog_posts_updated_at BEFORE UPDATE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_booking_advance_payments_updated_at BEFORE UPDATE ON public.booking_advance_payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_booking_bills_updated_at BEFORE UPDATE ON public.booking_bills FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_booking_price_negotiations_updated_at BEFORE UPDATE ON public.booking_price_negotiations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_provider_availability_updated_at BEFORE UPDATE ON public.provider_availability FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_provider_rating_trigger AFTER UPDATE OF customer_rating ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_provider_rating();
CREATE TRIGGER update_provider_service_areas_updated_at BEFORE UPDATE ON public.provider_service_areas FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_service_category_charges_updated_at BEFORE UPDATE ON public.service_category_charges FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_service_providers_updated_at BEFORE UPDATE ON public.service_providers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_sub_services_updated_at BEFORE UPDATE ON public.sub_services FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_addresses_updated_at BEFORE UPDATE ON public.user_addresses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_memberships_updated_at BEFORE UPDATE ON public.user_memberships FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_roles_updated_at BEFORE UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ Foreign keys ============
ALTER TABLE ONLY public.booking_advance_payments
    ADD CONSTRAINT booking_advance_payments_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.booking_bills
    ADD CONSTRAINT booking_bills_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.booking_price_negotiations
    ADD CONSTRAINT booking_price_negotiations_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES public.service_providers(id);
ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id);
ALTER TABLE ONLY public.bookings
    ADD CONSTRAINT bookings_sub_service_id_fkey FOREIGN KEY (sub_service_id) REFERENCES public.sub_services(id);
ALTER TABLE ONLY public.blog_post_categories
    ADD CONSTRAINT fk_blog_post_categories_category FOREIGN KEY (category_id) REFERENCES public.blog_categories(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.blog_post_categories
    ADD CONSTRAINT fk_blog_post_categories_post FOREIGN KEY (post_id) REFERENCES public.blog_posts(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.blog_post_tags
    ADD CONSTRAINT fk_blog_post_tags_post FOREIGN KEY (post_id) REFERENCES public.blog_posts(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.blog_post_tags
    ADD CONSTRAINT fk_blog_post_tags_tag FOREIGN KEY (tag_id) REFERENCES public.blog_tags(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_default_address_id_fkey FOREIGN KEY (default_address_id) REFERENCES public.user_addresses(id);
ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.provider_availability
    ADD CONSTRAINT provider_availability_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES public.service_providers(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.provider_services
    ADD CONSTRAINT provider_services_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES public.service_providers(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.provider_services
    ADD CONSTRAINT provider_services_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.service_category_charges
    ADD CONSTRAINT service_category_charges_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.sub_services
    ADD CONSTRAINT sub_services_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE;

-- ============ Extra indexes ============
CREATE INDEX idx_profiles_phone ON public.profiles (phone);
CREATE INDEX idx_profiles_default_address_id ON public.profiles (default_address_id);
CREATE INDEX idx_bookings_user_created ON public.bookings (user_id, created_at DESC);
CREATE INDEX idx_bookings_provider_id ON public.bookings (provider_id);
CREATE INDEX idx_bookings_service_id ON public.bookings (service_id);
CREATE INDEX idx_bookings_sub_service_id ON public.bookings (sub_service_id);
CREATE INDEX idx_payments_booking_id ON public.payments (booking_id);
CREATE INDEX idx_booking_status_history_booking_id ON public.booking_status_history (booking_id);
CREATE INDEX idx_provider_availability_provider_id ON public.provider_availability (provider_id);
CREATE INDEX idx_provider_services_service_id ON public.provider_services (service_id);
CREATE INDEX idx_blog_post_categories_category_id ON public.blog_post_categories (category_id);
CREATE INDEX idx_blog_post_tags_tag_id ON public.blog_post_tags (tag_id);

ALTER TABLE ONLY public.payments
  ADD CONSTRAINT payments_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.booking_status_history
  ADD CONSTRAINT booking_status_history_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.provider_service_areas
  ADD CONSTRAINT provider_service_areas_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES public.service_providers(id) ON DELETE CASCADE;
ALTER TABLE ONLY public.user_roles
  ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER VIEW public.available_sub_services SET (security_invoker = on);

-- ============ Grants ============
GRANT SELECT ON public.services, public.sub_services, public.available_sub_services,
  public.blog_categories, public.blog_tags, public.blog_posts, public.blog_post_categories, public.blog_post_tags TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.services, public.sub_services, public.blog_categories, public.blog_tags, public.blog_posts,
  public.blog_post_categories, public.blog_post_tags, public.profiles, public.user_roles, public.user_addresses,
  public.service_providers, public.provider_services, public.provider_availability, public.provider_service_areas,
  public.bookings, public.payments, public.booking_status_history, public.booking_price_negotiations,
  public.booking_advance_payments, public.booking_bills, public.service_category_charges, public.user_memberships
  TO authenticated;
GRANT SELECT ON public.available_sub_services TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

-- ============ Row level security ============
ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_advance_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_price_negotiations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phone_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_service_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_category_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sub_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
-- phone_verifications: no policies on purpose. Only the server (service role) reads or writes login codes.

-- profiles
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

-- user_roles
CREATE POLICY "user_roles_select" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "user_roles_insert" ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK ((user_id = (select auth.uid()) AND role = 'provider') OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "user_roles_update_admin" ON public.user_roles FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "user_roles_delete_admin" ON public.user_roles FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- user_addresses
CREATE POLICY "user_addresses_select_own" ON public.user_addresses FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));
CREATE POLICY "user_addresses_insert_own" ON public.user_addresses FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "user_addresses_update_own" ON public.user_addresses FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "user_addresses_delete_own" ON public.user_addresses FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- services / sub_services: everyone reads, only admins change
CREATE POLICY "services_select_anon" ON public.services FOR SELECT TO anon USING (true);
CREATE POLICY "services_select_auth" ON public.services FOR SELECT TO authenticated USING (true);
CREATE POLICY "services_insert_admin" ON public.services FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "services_update_admin" ON public.services FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "services_delete_admin" ON public.services FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "sub_services_select_anon" ON public.sub_services FOR SELECT TO anon USING (true);
CREATE POLICY "sub_services_select_auth" ON public.sub_services FOR SELECT TO authenticated USING (true);
CREATE POLICY "sub_services_insert_admin" ON public.sub_services FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "sub_services_update_admin" ON public.sub_services FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "sub_services_delete_admin" ON public.sub_services FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- service_category_charges
CREATE POLICY "service_charges_select_auth" ON public.service_category_charges FOR SELECT TO authenticated USING (true);
CREATE POLICY "service_charges_insert_admin" ON public.service_category_charges FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "service_charges_update_admin" ON public.service_category_charges FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "service_charges_delete_admin" ON public.service_category_charges FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- service_providers
CREATE POLICY "service_providers_select" ON public.service_providers FOR SELECT TO authenticated
  USING (status = 'approved' OR user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "service_providers_insert" ON public.service_providers FOR INSERT TO authenticated
  WITH CHECK ((user_id = (select auth.uid()) AND status = 'pending') OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "service_providers_update" ON public.service_providers FOR UPDATE TO authenticated
  USING ((user_id = (select auth.uid()) AND status = 'pending') OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((user_id = (select auth.uid()) AND status = 'pending') OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "service_providers_delete_admin" ON public.service_providers FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- provider_services / provider_availability / provider_service_areas
CREATE POLICY "provider_services_select_auth" ON public.provider_services FOR SELECT TO authenticated USING (true);
CREATE POLICY "provider_services_insert" ON public.provider_services FOR INSERT TO authenticated
  WITH CHECK (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "provider_services_update" ON public.provider_services FOR UPDATE TO authenticated
  USING (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "provider_services_delete" ON public.provider_services FOR DELETE TO authenticated
  USING (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "provider_availability_select_auth" ON public.provider_availability FOR SELECT TO authenticated USING (true);
CREATE POLICY "provider_availability_insert" ON public.provider_availability FOR INSERT TO authenticated
  WITH CHECK (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "provider_availability_update" ON public.provider_availability FOR UPDATE TO authenticated
  USING (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "provider_availability_delete" ON public.provider_availability FOR DELETE TO authenticated
  USING (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "provider_service_areas_select_auth" ON public.provider_service_areas FOR SELECT TO authenticated USING (true);
CREATE POLICY "provider_service_areas_insert" ON public.provider_service_areas FOR INSERT TO authenticated
  WITH CHECK (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "provider_service_areas_update" ON public.provider_service_areas FOR UPDATE TO authenticated
  USING (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "provider_service_areas_delete" ON public.provider_service_areas FOR DELETE TO authenticated
  USING (provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));

-- bookings
CREATE POLICY "bookings_select" ON public.bookings FOR SELECT TO authenticated
  USING (user_id = (select auth.uid())
    OR provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bookings_insert" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bookings_update" ON public.bookings FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid())
    OR provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (user_id = (select auth.uid())
    OR provider_id IN (SELECT id FROM public.service_providers WHERE user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bookings_delete_admin" ON public.bookings FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- payments
CREATE POLICY "payments_select" ON public.payments FOR SELECT TO authenticated
  USING (booking_id IN (SELECT id FROM public.bookings WHERE user_id = (select auth.uid()))
    OR booking_id IN (SELECT b.id FROM public.bookings b JOIN public.service_providers sp ON sp.id = b.provider_id WHERE sp.user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "payments_insert_admin" ON public.payments FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "payments_update_admin" ON public.payments FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "payments_delete_admin" ON public.payments FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- booking_status_history
CREATE POLICY "status_history_select" ON public.booking_status_history FOR SELECT TO authenticated
  USING (booking_id IN (SELECT id FROM public.bookings WHERE user_id = (select auth.uid()))
    OR booking_id IN (SELECT b.id FROM public.bookings b JOIN public.service_providers sp ON sp.id = b.provider_id WHERE sp.user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "status_history_insert" ON public.booking_status_history FOR INSERT TO authenticated
  WITH CHECK (booking_id IN (SELECT b.id FROM public.bookings b JOIN public.service_providers sp ON sp.id = b.provider_id WHERE sp.user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "status_history_update_admin" ON public.booking_status_history FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "status_history_delete_admin" ON public.booking_status_history FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- booking_price_negotiations
CREATE POLICY "negotiations_select" ON public.booking_price_negotiations FOR SELECT TO authenticated
  USING (booking_id IN (SELECT id FROM public.bookings WHERE user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "negotiations_insert_admin" ON public.booking_price_negotiations FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "negotiations_update" ON public.booking_price_negotiations FOR UPDATE TO authenticated
  USING (booking_id IN (SELECT id FROM public.bookings WHERE user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (booking_id IN (SELECT id FROM public.bookings WHERE user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "negotiations_delete_admin" ON public.booking_price_negotiations FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- booking_advance_payments
CREATE POLICY "advance_payments_select" ON public.booking_advance_payments FOR SELECT TO authenticated
  USING (booking_id IN (SELECT id FROM public.bookings WHERE user_id = (select auth.uid()))
    OR booking_id IN (SELECT b.id FROM public.bookings b JOIN public.service_providers sp ON sp.id = b.provider_id WHERE sp.user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "advance_payments_insert_admin" ON public.booking_advance_payments FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "advance_payments_update_admin" ON public.booking_advance_payments FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "advance_payments_delete_admin" ON public.booking_advance_payments FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- booking_bills
CREATE POLICY "bills_select" ON public.booking_bills FOR SELECT TO authenticated
  USING (booking_id IN (SELECT id FROM public.bookings WHERE user_id = (select auth.uid()))
    OR booking_id IN (SELECT b.id FROM public.bookings b JOIN public.service_providers sp ON sp.id = b.provider_id WHERE sp.user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bills_insert" ON public.booking_bills FOR INSERT TO authenticated
  WITH CHECK (booking_id IN (SELECT b.id FROM public.bookings b JOIN public.service_providers sp ON sp.id = b.provider_id WHERE sp.user_id = (select auth.uid()))
    OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bills_update_admin" ON public.booking_bills FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "bills_delete_admin" ON public.booking_bills FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- user_memberships
CREATE POLICY "memberships_select" ON public.user_memberships FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "memberships_insert" ON public.user_memberships FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "memberships_update_admin" ON public.user_memberships FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "memberships_delete_admin" ON public.user_memberships FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- blog
CREATE POLICY "blog_categories_select_anon" ON public.blog_categories FOR SELECT TO anon USING (true);
CREATE POLICY "blog_categories_select_auth" ON public.blog_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "blog_categories_insert_admin" ON public.blog_categories FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_categories_update_admin" ON public.blog_categories FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_categories_delete_admin" ON public.blog_categories FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "blog_tags_select_anon" ON public.blog_tags FOR SELECT TO anon USING (true);
CREATE POLICY "blog_tags_select_auth" ON public.blog_tags FOR SELECT TO authenticated USING (true);
CREATE POLICY "blog_tags_insert_admin" ON public.blog_tags FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_tags_update_admin" ON public.blog_tags FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_tags_delete_admin" ON public.blog_tags FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "blog_posts_select_anon" ON public.blog_posts FOR SELECT TO anon USING (status = 'published');
CREATE POLICY "blog_posts_select_auth" ON public.blog_posts FOR SELECT TO authenticated
  USING (status = 'published' OR author_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_posts_insert_admin" ON public.blog_posts FOR INSERT TO authenticated
  WITH CHECK (author_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_posts_update" ON public.blog_posts FOR UPDATE TO authenticated
  USING (author_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (author_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_posts_delete_admin" ON public.blog_posts FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "blog_post_categories_select_anon" ON public.blog_post_categories FOR SELECT TO anon USING (true);
CREATE POLICY "blog_post_categories_select_auth" ON public.blog_post_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "blog_post_categories_insert" ON public.blog_post_categories FOR INSERT TO authenticated
  WITH CHECK (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_post_categories_update" ON public.blog_post_categories FOR UPDATE TO authenticated
  USING (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_post_categories_delete" ON public.blog_post_categories FOR DELETE TO authenticated
  USING (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "blog_post_tags_select_anon" ON public.blog_post_tags FOR SELECT TO anon USING (true);
CREATE POLICY "blog_post_tags_select_auth" ON public.blog_post_tags FOR SELECT TO authenticated USING (true);
CREATE POLICY "blog_post_tags_insert" ON public.blog_post_tags FOR INSERT TO authenticated
  WITH CHECK (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_post_tags_update" ON public.blog_post_tags FOR UPDATE TO authenticated
  USING (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "blog_post_tags_delete" ON public.blog_post_tags FOR DELETE TO authenticated
  USING (post_id IN (SELECT id FROM public.blog_posts WHERE author_id = (select auth.uid())) OR (select public.has_role((select auth.uid()), 'admin')));

-- ============ Sign-up triggers ============
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE TRIGGER on_auth_user_created_role AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();

-- ============ Live updates ============
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_roles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.service_providers;
