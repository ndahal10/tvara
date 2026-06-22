-- race_predictions was created without a GRANT to authenticated role.
-- Without this, client-side SELECT queries return no rows even with a valid RLS policy.
GRANT SELECT ON public.race_predictions TO authenticated;
