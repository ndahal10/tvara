import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';
import { withMetrics } from '@/lib/withMetrics';

async function getVerifiedUserId(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  try {
    const { data: { user }, error } = await adminClient.auth.getUser(token);
    if (error || !user) return null;
    return user.id;
  } catch {
    return null;
  }
}

// GET /api/strava/status
//
// Returns whether the user has a Strava connection and when they last synced.
// Used by the frontend to show/hide the "Connect Strava" vs "Sync Runs" button.

async function handler(req: NextRequest): Promise<NextResponse> {
  const userId = await getVerifiedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: conn } = await adminClient
    .from('strava_connections')
    .select('last_synced_at')
    .eq('user_id', userId)
    .single();

  return NextResponse.json({
    connected: !!conn,
    lastSyncedAt: conn?.last_synced_at ?? null,
  });
}

export const GET = withMetrics('/api/strava/status', handler);
