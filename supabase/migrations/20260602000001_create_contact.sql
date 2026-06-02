create table public.contact_messages (
  id         uuid        primary key default gen_random_uuid(),
  name       text        not null,
  email      text        not null,
  message    text        not null,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

-- No user-facing policies — admin reads via service role only
