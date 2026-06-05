import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';
import { getValidAccessToken, fetchStravaRuns, mapActivityToRunLog } from '@/lib/strava';
import { withMetrics } from '@/lib/withMetrics';
import { checkDailyPlanLimit, generateAndSavePlan } from '@/lib/planGeneration';

// ─── Auth helper (mirrors /api/log pattern) ───────────────────────────────────

async function getVerifiedUserId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;

  const token = authHeader.slice(7);
  try {
    const { data: { user }, error } = await adminClient.auth.getUser(token);
    if (error || !user) return null;
    return user.id;
  } catch (err) {
    console.error('[strava/sync] getUser failed:', err instanceof Error ? err.message : String(err));
    return null;
  }
}

// ─── POST /api/strava/sync ────────────────────────────────────────────────────
//
// Fetches new runs from Strava and inserts them into run_logs.
// Incremental: uses last_synced_at as the lower bound so only new activities
// are fetched. On first sync, defaults to the last 30 days.
//
// Deduplication: upsert with onConflict='strava_activity_id' + ignoreDuplicates
// means calling sync twice is safe — the second call inserts nothing.

async function handler(req: NextRequest): Promise<NextResponse> {
  const userId = await getVerifiedUserId(req);
  if (!userId) {
    return NextResponse.json(
      { error: 'Unauthorized — valid session token required' },
      { status: 401 }
    );
  }

  // Verify the user has a Strava connection and get last sync time.
  const { data: conn, error: connError } = await adminClient
    .from('strava_connections')
    .select('last_synced_at')
    .eq('user_id', userId)
    .single();

  if (connError || !conn) {
    return NextResponse.json(
      { error: 'No Strava account connected' },
      { status: 400 }
    );
  }

  // Determine the `after` Unix timestamp for the Strava API query.
  // First sync: last 30 days. Subsequent syncs: since last sync.
  const afterUnix = conn.last_synced_at
    ? Math.floor(new Date(conn.last_synced_at).getTime() / 1000)
    : Math.floor(Date.now() / 1000) - 30 * 24 * 60 * 60;

  let accessToken: string;
  try {
    accessToken = await getValidAccessToken(userId);
  } catch (err) {
    console.error('[strava/sync] token error:', err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: 'Failed to authenticate with Strava — try reconnecting' },
      { status: 502 }
    );
  }

  let activities;
  try {
    activities = await fetchStravaRuns(accessToken, afterUnix);
  } catch (err) {
    console.error('[strava/sync] fetch error:', err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: 'Failed to fetch activities from Strava' },
      { status: 502 }
    );
  }

  let imported = 0;
  if (activities.length > 0) {
    const rows = activities.map((a) => mapActivityToRunLog(a, userId));

    const { data: inserted, error: upsertError } = await adminClient
      .from('run_logs')
      .upsert(rows, { onConflict: 'strava_activity_id', ignoreDuplicates: true })
      .select('id');

    if (upsertError) {
      console.error('[strava/sync] upsert error:', upsertError.message);
      return NextResponse.json({ error: 'Failed to save runs' }, { status: 500 });
    }

    imported = inserted?.length ?? 0;
  }

  // Update last_synced_at regardless of how many runs were imported.
  await adminClient
    .from('strava_connections')
    .update({ last_synced_at: new Date().toISOString() })
    .eq('user_id', userId);

  // Regenerate the training plan if new runs came in and the daily limit allows.
  let planGenerated = false;
  let planLimitReached = false;
  if (imported > 0) {
    const today = new Date().toISOString().slice(0, 10);
    const { allowed } = await checkDailyPlanLimit(userId, today);
    if (allowed) {
      try {
        await generateAndSavePlan(userId);
        planGenerated = true;
      } catch (err) {
        console.error('[strava/sync] plan generation failed:', err instanceof Error ? err.message : String(err));
        // Non-fatal — runs were imported successfully, plan generation can be retried by logging a run.
      }
    } else {
      planLimitReached = true;
    }
  }

  return NextResponse.json({ imported, planGenerated, planLimitReached });
}

export const POST = withMetrics('/api/strava/sync', handler);
