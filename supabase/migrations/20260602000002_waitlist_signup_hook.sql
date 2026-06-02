-- Hook called by Supabase Auth before creating any new user.
-- Rejects signup if the email is not approved on the waitlist.
create or replace function public.before_user_created(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.waitlist
    where email = event->>'email'
    and status = 'approved'
  ) then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 422,
        'message', 'Your application is pending review. You''ll receive an email when approved.'
      )
    );
  end if;

  return event;
end;
$$;

grant execute on function public.before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function public.before_user_created(jsonb) from public, anon, authenticated;
