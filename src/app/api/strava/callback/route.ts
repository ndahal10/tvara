import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';
import { StravaTokenResponseSchema } from '@/lib/strava';

// GET /api/strava/callback
//
// Strava redirects here after the user approves (or denies) the OAuth prompt.
// Query params from Strava: code, state, scope (on approval) or error (on denial).
//
// Security:
// - Verifies the state param matches the httpOnly cookie set in /api/strava/connect.
//   Mismatch = CSRF attempt or session expiry → abort.
// - Validates the token response with Zod before writing to the DB.
// - Uses upsert so re-connecting a Strava account (e.g. after revoking) just
//   updates the tokens rather than creating a duplicate row.
// - Never accepts a user-supplied redirect target — always goes to /dashboard.

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const stravaError = searchParams.get('error');

  const dashboardUrl = `${origin}/dashboard`;
  const errorUrl = `${origin}/dashboard?strava_error=`;

  // User denied access on Strava's side.
  if (stravaError) {
    return NextResponse.redirect(`${errorUrl}access_denied`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${errorUrl}missing_params`);
  }

  // CSRF check: state must match the cookie set during /api/strava/connect.
  const cookieState = request.cookies.get('strava_oauth_state')?.value;
  if (!cookieState || state !== cookieState) {
    return NextResponse.redirect(`${errorUrl}invalid_state`);
  }

  // Verify the user still has a valid Supabase session.
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  // Exchange the authorization code for tokens.
  let tokenData: ReturnType<typeof StravaTokenResponseSchema.parse>;
  try {
    const res = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.STRAVA_CLIENT_ID,
        client_secret: process.env.STRAVA_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
      }),
    });

    if (!res.ok) {
      console.error('[strava/callback] token exchange failed:', res.status);
      return NextResponse.redirect(`${errorUrl}token_exchange_failed`);
    }

    const parsed = StravaTokenResponseSchema.safeParse(await res.json());
    if (!parsed.success) {
      console.error('[strava/callback] unexpected token response shape');
      return NextResponse.redirect(`${errorUrl}token_exchange_failed`);
    }

    tokenData = parsed.data;
  } catch (err) {
    console.error('[strava/callback] fetch error:', err instanceof Error ? err.message : String(err));
    return NextResponse.redirect(`${errorUrl}token_exchange_failed`);
  }

  // Persist the connection. Upsert handles re-authorization gracefully.
  const { error: upsertError } = await adminClient
    .from('strava_connections')
    .upsert(
      {
        user_id: user.id,
        athlete_id: tokenData.athlete.id,
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        expires_at: tokenData.expires_at,
      },
      { onConflict: 'user_id' }
    );

  if (upsertError) {
    console.error('[strava/callback] upsert failed:', upsertError.message);
    return NextResponse.redirect(`${errorUrl}db_error`);
  }

  // Clear the state cookie and redirect to dashboard.
  const response = NextResponse.redirect(`${dashboardUrl}?strava=connected`);
  response.cookies.set('strava_oauth_state', '', {
    httpOnly: true,
    maxAge: 0,
    path: '/',
  });
  return response;
}
