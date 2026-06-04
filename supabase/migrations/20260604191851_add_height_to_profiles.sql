alter table public.profiles
  add column if not exists height_inches integer check (height_inches between 36 and 96);
