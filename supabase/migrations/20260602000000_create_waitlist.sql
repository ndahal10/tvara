create table public.waitlist (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  email       text        not null unique,
  reason      text        not null,
  status      text        not null default 'pending'
                          check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  approved_at timestamptz
);

alter table public.waitlist enable row level security;

-- Anyone can submit to the waitlist
create policy "public_insert_waitlist"
  on public.waitlist for insert
  with check (true);

-- No user-facing read policy — admin operations use service role
