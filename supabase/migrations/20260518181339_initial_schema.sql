-- profiles: one row per authenticated user, created at onboarding
CREATE TABLE public.profiles (
  id                   uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name                 text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  age                  integer NOT NULL CHECK (age BETWEEN 13 AND 100),
  gender               text NOT NULL CHECK (gender IN ('male', 'female', 'non_binary', 'prefer_not_to_say')),
  weight_lbs           numeric NOT NULL CHECK (weight_lbs > 0),
  fitness_level        text NOT NULL CHECK (fitness_level IN ('beginner', 'intermediate', 'advanced', 'elite')),
  weekly_mileage_miles numeric NOT NULL DEFAULT 0 CHECK (weekly_mileage_miles BETWEEN 0 AND 150),
  injury_history       text CHECK (char_length(injury_history) <= 1000),
  availability_days    integer NOT NULL CHECK (availability_days BETWEEN 1 AND 7),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

-- race_events: target races the user is training toward
CREATE TABLE public.race_events (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name              text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  distance          text NOT NULL CHECK (distance IN ('5k', '10k', 'half_marathon', 'marathon', 'ultra', 'other')),
  race_date         date NOT NULL,
  goal_time_seconds integer CHECK (goal_time_seconds > 0),
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- run_logs: individual completed runs logged by the user
CREATE TABLE public.run_logs (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date                       date NOT NULL,
  distance_miles             numeric NOT NULL CHECK (distance_miles > 0),
  duration_minutes           numeric NOT NULL CHECK (duration_minutes > 0),
  average_pace_mins_per_mile numeric CHECK (average_pace_mins_per_mile > 0),
  average_heart_rate         integer CHECK (average_heart_rate > 0),
  max_heart_rate             integer CHECK (max_heart_rate > 0),
  cadence                    integer CHECK (cadence > 0),
  notes                      text CHECK (char_length(notes) <= 500),
  created_at                 timestamptz NOT NULL DEFAULT now()
);

-- training_plans: AI-generated plans, all history kept (is_active flags the current one)
CREATE TABLE public.training_plans (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  race_event_id  uuid REFERENCES public.race_events(id) ON DELETE SET NULL,
  generated_at   timestamptz NOT NULL DEFAULT now(),
  prompt_version text NOT NULL CHECK (prompt_version ~ '^\d+\.\d+\.\d+$'),
  weekly_plan    jsonb NOT NULL DEFAULT '[]'::jsonb,
  reasoning      text NOT NULL CHECK (char_length(reasoning) <= 2000),
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX run_logs_user_date_idx        ON public.run_logs (user_id, date DESC);
CREATE INDEX race_events_user_date_idx     ON public.race_events (user_id, race_date ASC);
CREATE INDEX training_plans_active_idx     ON public.training_plans (user_id) WHERE is_active = true;
CREATE INDEX training_plans_user_created_idx ON public.training_plans (user_id, created_at DESC);

-- Auto-update updated_at on profiles
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- RLS: enabled on all tables
ALTER TABLE public.profiles        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.race_events     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.run_logs        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_plans  ENABLE ROW LEVEL SECURITY;

-- profiles: no DELETE policy — users contact support to delete accounts
CREATE POLICY "select own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- race_events
CREATE POLICY "select own race events" ON public.race_events FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert own race events" ON public.race_events FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own race events" ON public.race_events FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete own race events" ON public.race_events FOR DELETE USING (auth.uid() = user_id);

-- run_logs
CREATE POLICY "select own run logs" ON public.run_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert own run logs" ON public.run_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own run logs" ON public.run_logs FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete own run logs" ON public.run_logs FOR DELETE USING (auth.uid() = user_id);

-- training_plans: no DELETE — keep history for debugging AI output regressions
CREATE POLICY "select own training plans" ON public.training_plans FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "insert own training plans" ON public.training_plans FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update own training plans" ON public.training_plans FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Explicit grants required since April 2026 (tables no longer auto-exposed to the Data API)
GRANT SELECT, INSERT, UPDATE         ON public.profiles       TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.race_events    TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.run_logs       TO authenticated;
GRANT SELECT, INSERT, UPDATE         ON public.training_plans TO authenticated;
