-- Enums
CREATE TYPE public.payment_status AS ENUM ('pending','paid','failed','cancelled','refunded');
CREATE TYPE public.generation_status AS ENUM ('awaiting_payment','awaiting_generation','generating','ready','failed');
CREATE TYPE public.risk_level AS ENUM ('low','moderate','high','critical');
CREATE TYPE public.verification_status AS ENUM ('unverified','pending','verified','rejected');
CREATE TYPE public.time_period AS ENUM ('manha','tarde','noite','madrugada','dia_todo');

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text CHECK (char_length(full_name) <= 80),
  avatar_url text CHECK (char_length(avatar_url) <= 500),
  preferred_language text NOT NULL DEFAULT 'pt-BR' CHECK (preferred_language IN ('pt-BR','en','es')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile select" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, left(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), 80))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- travel_preferences
CREATE TABLE public.travel_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  trip_duration smallint NOT NULL CHECK (trip_duration BETWEEN 1 AND 15),
  travelers_count smallint NOT NULL CHECK (travelers_count BETWEEN 1 AND 20),
  budget_brl numeric(10,2) NOT NULL CHECK (budget_brl BETWEEN 100 AND 50000),
  traveler_profile text NOT NULL CHECK (char_length(traveler_profile) <= 60),
  interests text[] NOT NULL DEFAULT '{}',
  food_preferences text[] NOT NULL DEFAULT '{}',
  available_hours text[] NOT NULL DEFAULT '{}',
  transport_preferences text[] NOT NULL DEFAULT '{}',
  starting_location text CHECK (char_length(starting_location) <= 120),
  safety_preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX travel_preferences_user_idx ON public.travel_preferences (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.travel_preferences TO authenticated;
GRANT ALL ON public.travel_preferences TO service_role;
ALTER TABLE public.travel_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own prefs select" ON public.travel_preferences FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own prefs insert" ON public.travel_preferences FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own prefs update" ON public.travel_preferences FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own prefs delete" ON public.travel_preferences FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- itineraries (written only by the server)
CREATE TABLE public.itineraries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferences_id uuid REFERENCES public.travel_preferences(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) <= 120),
  preview_content jsonb,
  generation_status public.generation_status NOT NULL DEFAULT 'awaiting_payment',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX itineraries_user_idx ON public.itineraries (user_id, created_at DESC);
CREATE INDEX itineraries_prefs_idx ON public.itineraries (preferences_id);
GRANT SELECT ON public.itineraries TO authenticated;
GRANT ALL ON public.itineraries TO service_role;
ALTER TABLE public.itineraries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own itineraries select" ON public.itineraries FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE TRIGGER itineraries_updated BEFORE UPDATE ON public.itineraries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- payments (written only by the server / gateway webhook)
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  itinerary_id uuid NOT NULL REFERENCES public.itineraries(id) ON DELETE RESTRICT,
  amount_cents integer NOT NULL DEFAULT 100 CHECK (amount_cents = 100),
  currency char(3) NOT NULL DEFAULT 'BRL' CHECK (currency = 'BRL'),
  payment_provider text NOT NULL CHECK (char_length(payment_provider) <= 40),
  provider_payment_id text NOT NULL CHECK (char_length(provider_payment_id) <= 200),
  status public.payment_status NOT NULL DEFAULT 'pending',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (payment_provider, provider_payment_id),
  CHECK ((status IN ('paid','refunded')) = (paid_at IS NOT NULL))
);
CREATE INDEX payments_user_idx ON public.payments (user_id, created_at DESC);
CREATE INDEX payments_itinerary_idx ON public.payments (itinerary_id);
CREATE UNIQUE INDEX payments_one_paid_per_itinerary ON public.payments (itinerary_id) WHERE status = 'paid';
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own payments select" ON public.payments FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

-- itinerary_contents (private; owner reads only after a paid payment)
CREATE TABLE public.itinerary_contents (
  itinerary_id uuid PRIMARY KEY REFERENCES public.itineraries(id) ON DELETE CASCADE,
  full_content jsonb NOT NULL,
  cost_estimate jsonb,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.itinerary_contents TO authenticated;
GRANT ALL ON public.itinerary_contents TO service_role;
ALTER TABLE public.itinerary_contents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads paid content" ON public.itinerary_contents FOR SELECT TO authenticated USING (
  itinerary_id IN (
    SELECT p.itinerary_id FROM public.payments p
    WHERE p.user_id = (select auth.uid()) AND p.status = 'paid'
  )
);
CREATE TRIGGER itinerary_contents_updated BEFORE UPDATE ON public.itinerary_contents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- tourist_places
CREATE TABLE public.tourist_places (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) <= 160),
  category text NOT NULL CHECK (char_length(category) <= 60),
  description text,
  address text,
  latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  contact text,
  opening_hours text,
  source_url text,
  verification_status public.verification_status NOT NULL DEFAULT 'unverified',
  last_verified_at timestamptz,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tourist_places_published_idx ON public.tourist_places (is_published, category);
GRANT SELECT ON public.tourist_places TO anon, authenticated;
GRANT ALL ON public.tourist_places TO service_role;
ALTER TABLE public.tourist_places ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published places" ON public.tourist_places FOR SELECT TO anon, authenticated USING (is_published);
CREATE TRIGGER tourist_places_updated BEFORE UPDATE ON public.tourist_places FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- risk_areas
CREATE TABLE public.risk_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  area_name text NOT NULL CHECK (char_length(area_name) <= 160),
  latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  geometry jsonb,
  time_period public.time_period NOT NULL DEFAULT 'dia_todo',
  risk_level public.risk_level,
  description text,
  safety_recommendations text,
  source_name text,
  source_url text,
  reference_date date,
  last_verified_at timestamptz,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT is_published OR source_name IS NOT NULL)
);
CREATE INDEX risk_areas_published_idx ON public.risk_areas (is_published, time_period);
GRANT SELECT ON public.risk_areas TO anon, authenticated;
GRANT ALL ON public.risk_areas TO service_role;
ALTER TABLE public.risk_areas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published risk areas" ON public.risk_areas FOR SELECT TO anon, authenticated USING (is_published);
CREATE TRIGGER risk_areas_updated BEFORE UPDATE ON public.risk_areas FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- safety_alerts
CREATE TABLE public.safety_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) <= 160),
  description text,
  category text NOT NULL CHECK (char_length(category) <= 60),
  area_id uuid REFERENCES public.risk_areas(id) ON DELETE SET NULL,
  source_url text,
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  is_published boolean NOT NULL DEFAULT false,
  CHECK (valid_until IS NULL OR valid_until > valid_from)
);
CREATE INDEX safety_alerts_area_idx ON public.safety_alerts (area_id);
CREATE INDEX safety_alerts_published_idx ON public.safety_alerts (is_published, valid_from DESC);
GRANT SELECT ON public.safety_alerts TO anon, authenticated;
GRANT ALL ON public.safety_alerts TO service_role;
ALTER TABLE public.safety_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published alerts" ON public.safety_alerts FOR SELECT TO anon, authenticated USING (is_published);

-- analytics_events (insert-only from the browser; financial events only from the server)
CREATE TABLE public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  anonymous_session_id uuid NOT NULL,
  event_name text NOT NULL CHECK (event_name IN ('site_visit','form_started','form_completed','preview_viewed','checkout_started','payment_confirmed','itinerary_unlocked','map_viewed','return_visit')),
  event_metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(event_metadata) <= 2048),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX analytics_events_name_idx ON public.analytics_events (event_name, created_at DESC);
CREATE INDEX analytics_events_user_idx ON public.analytics_events (user_id);
GRANT INSERT ON public.analytics_events TO anon, authenticated;
GRANT ALL ON public.analytics_events TO service_role;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon logs client events" ON public.analytics_events FOR INSERT TO anon WITH CHECK (
  user_id IS NULL AND event_name NOT IN ('payment_confirmed','itinerary_unlocked')
);
CREATE POLICY "Users log client events" ON public.analytics_events FOR INSERT TO authenticated WITH CHECK (
  (user_id IS NULL OR user_id = (select auth.uid())) AND event_name NOT IN ('payment_confirmed','itinerary_unlocked')
);