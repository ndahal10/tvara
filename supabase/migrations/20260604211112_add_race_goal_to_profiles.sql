alter table public.profiles
  add column if not exists race_goal_distance text
    check (race_goal_distance in ('5k', '10k', 'half_marathon', 'marathon', 'ultra', 'none'));
