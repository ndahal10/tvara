import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// GET /api/strava/connect
//
// Initiates the Strava OAuth flow. Must be hit via browser navigation (not
// fetch) because it sets an httpOnly cookie and issues a 302 redirect.
//
// Security:
// - Requires an authenticated Supabase session (cookie-based).
// - Generates a random state token stored in an httpOnly cookie to prevent
//   CSRF — someone on another site cannot complete your Strava OAuth flow
//   because they cannot read or set your cookies.
// - sameSite=lax (not strict) is required: Strava's redirect is cross-site
//   navigation, and strict would cause the cookie to be omitted on return.

export async function GET(request: NextRequest) {
  if (!process.env.STRAVA_CLIENT_ID || !process.env.STRAVA_CLIENT_SECRET) {
    return NextResponse.json(
      { error: 'Strava integration is not configured' },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const state = crypto.randomUUID();
  const origin = new URL(request.url).origin;

  const stravaUrl = new URL('https://www.strava.com/oauth/authorize');
  stravaUrl.searchParams.set('client_id', process.env.STRAVA_CLIENT_ID);
  stravaUrl.searchParams.set('redirect_uri', `${origin}/api/strava/callback`);
  stravaUrl.searchParams.set('response_type', 'code');
  stravaUrl.searchParams.set('scope', 'activity:read_all');
  stravaUrl.searchParams.set('state', state);

  const response = NextResponse.redirect(stravaUrl);
  response.cookies.set('strava_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 300, // 5 minutes — long enough to complete OAuth
    path: '/',
  });

  return response;
}
