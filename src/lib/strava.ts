import { z } from 'zod';
import { adminClient } from './supabase/admin';

// ─── Strava API response schemas ──────────────────────────────────────────────
//
// We only pull the fields we use. Zod strips unknown fields by default, so
// extra fields in Strava's response are silently dropped — no data leaks into
// the DB from unexpected Strava additions.

export const StravaTokenResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_at: z.number().int().positive(),
  athlete: z.object({ id: z.number().int().positive() }),
});

const StravaRefreshResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_at: z.number().int().positive(),
});

const StravaActivitySchema = z.object({
  id: z.number().int().positive(),
  sport_type: z.string(),
  start_date_local: z.string(),
  distance: z.number().nonnegative(),     // meters
  moving_time: z.number().int().positive(), // seconds
  average_speed: z.number().nonnegative().optional(),  // m/s
  average_heartrate: z.number().positive().optional(), // BPM
  max_heartrate: z.number().positive().optional(),     // BPM
  average_cadence: z.number().positive().optional(),   // steps/min per foot (half-cadence)
});

const StravaActivitiesSchema = z.array(StravaActivitySchema);

type StravaActivity = z.infer<typeof StravaActivitySchema>;

// ─── Constants ────────────────────────────────────────────────────────────────

const METERS_PER_MILE = 1609.344;

// Strava sport types we treat as running activities.
// VirtualRun = treadmill apps (Zwift etc). TrailRun has distinct surface data
// but maps cleanly to our run_logs schema.
const RUN_SPORT_TYPES = new Set(['Run', 'VirtualRun', 'TrailRun']);

// ─── Token management ─────────────────────────────────────────────────────────

export async function getValidAccessToken(userId: string): Promise<string> {
  const { data: conn, error } = await adminClient
    .from('strava_connections')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', userId)
    .single();

  if (error || !conn) throw new Error('No Strava connection found for this user');

  // Refresh 5 minutes early to avoid using a token that expires mid-request.
  const fiveMinFromNow = Math.floor(Date.now() / 1000) + 300;
  if (conn.expires_at > fiveMinFromNow) return conn.access_token;

  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token: conn.refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    throw new Error(`Strava token refresh failed with status ${res.status}`);
  }

  const parsed = StravaRefreshResponseSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error('Strava refresh response had unexpected shape');

  await adminClient
    .from('strava_connections')
    .update({
      access_token: parsed.data.access_token,
      refresh_token: parsed.data.refresh_token,
      expires_at: parsed.data.expires_at,
    })
    .eq('user_id', userId);

  return parsed.data.access_token;
}

// ─── Activity fetching ────────────────────────────────────────────────────────

export async function fetchStravaRuns(
  token: string,
  after?: number
): Promise<StravaActivity[]> {
  const url = new URL('https://www.strava.com/api/v3/athlete/activities');
  if (after !== undefined) url.searchParams.set('after', String(after));
  // 100 is the practical cap for a manual sync window. Strava's API max is 200.
  url.searchParams.set('per_page', '100');

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error(`Strava activities request failed with status ${res.status}`);
  }

  const parsed = StravaActivitiesSchema.safeParse(await res.json());
  if (!parsed.success) {
    throw new Error('Strava activities response had unexpected shape');
  }

  return parsed.data.filter((a) => RUN_SPORT_TYPES.has(a.sport_type));
}

// ─── Unit conversion ──────────────────────────────────────────────────────────

export function mapActivityToRunLog(activity: StravaActivity, userId: string) {
  const distanceMiles = activity.distance / METERS_PER_MILE;
  const durationMinutes = activity.moving_time / 60;

  let paceMinsPerMile: number | null = null;
  if (activity.average_speed && activity.average_speed > 0) {
    // average_speed is m/s → mins/mile
    paceMinsPerMile = METERS_PER_MILE / activity.average_speed / 60;
  }

  return {
    user_id: userId,
    // start_date_local is local time without timezone, e.g. "2026-06-05T07:30:00Z".
    // Slicing gives the correct local date regardless of server timezone.
    date: activity.start_date_local.slice(0, 10),
    distance_miles: Math.round(distanceMiles * 100) / 100,
    duration_minutes: Math.round(durationMinutes * 10) / 10,
    average_pace_mins_per_mile: paceMinsPerMile
      ? Math.round(paceMinsPerMile * 100) / 100
      : null,
    average_heart_rate: activity.average_heartrate
      ? Math.round(activity.average_heartrate)
      : null,
    max_heart_rate: activity.max_heartrate
      ? Math.round(activity.max_heartrate)
      : null,
    // Strava reports average_cadence in steps/min per foot (half-cadence).
    // Our schema stores full cadence (both feet), so multiply by 2.
    cadence: activity.average_cadence
      ? Math.round(activity.average_cadence * 2)
      : null,
    notes: null,
    is_calibration: false,
    energy_level: null,
    strava_activity_id: activity.id,
  };
}
