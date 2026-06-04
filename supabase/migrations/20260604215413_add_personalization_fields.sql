-- Personalization fields on profiles
alter table public.profiles
  add column if not exists preferred_run_time text
    check (preferred_run_time in ('morning', 'afternoon', 'evening', 'flexible')),
  add column if not exists terrain_preference text
    check (terrain_preference in ('road', 'trail', 'treadmill', 'mixed'));

-- Recovery signal on run logs
alter table public.run_logs
  add column if not exists energy_level integer
    check (energy_level between 1 and 5);

-- Plan feedback table
create table if not exists public.plan_feedback (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  plan_id     uuid references public.training_plans(id) on delete set null,
  rating      integer not null check (rating between 1 and 5),
  notes       text check (char_length(notes) <= 500),
  created_at  timestamptz not null default now()
);

alter table public.plan_feedback enable row level security;
create policy "select own feedback" on public.plan_feedback for select using (auth.uid() = user_id);
create policy "insert own feedback" on public.plan_feedback for insert with check (auth.uid() = user_id);
grant select, insert on public.plan_feedback to authenticated;
