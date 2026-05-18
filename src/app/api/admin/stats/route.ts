import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';

async function getVerifiedAdmin(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return false;

  const token = authHeader.slice(7);
  const { data: { user }, error } = await adminClient.auth.getUser(token);
  if (error || !user) return false;
  return user.app_metadata?.is_admin === true;
}

export async function GET(req: NextRequest) {
  const isAdmin = await getVerifiedAdmin(req);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { count: totalUsers },
    { count: totalRuns },
    { count: totalPlans },
    { count: runsToday },
    { count: plansToday },
    { data: activeUsersData },
    { data: recentRuns },
    { data: recentPlans },
  ] = await Promise.all([
    adminClient.from('profiles').select('*', { count: 'exact', head: true }),
    adminClient.from('run_logs').select('*', { count: 'exact', head: true }),
    adminClient.from('training_plans').select('*', { count: 'exact', head: true }),
    adminClient.from('run_logs')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${today}T00:00:00Z`),
    adminClient.from('training_plans')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', `${today}T00:00:00Z`),
    adminClient.from('run_logs')
      .select('user_id')
      .gte('created_at', weekAgo),
    adminClient.from('run_logs')
      .select('user_id, date, distance_miles, duration_minutes, created_at, profiles(name)')
      .order('created_at', { ascending: false })
      .limit(8),
    adminClient.from('training_plans')
      .select('user_id, generated_at, prompt_version, profiles(name)')
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  const activeUsersThisWeek = new Set((activeUsersData ?? []).map(r => r.user_id)).size;

  return NextResponse.json({
    totalUsers: totalUsers ?? 0,
    totalRuns: totalRuns ?? 0,
    totalPlans: totalPlans ?? 0,
    runsToday: runsToday ?? 0,
    plansToday: plansToday ?? 0,
    activeUsersThisWeek,
    recentRuns: recentRuns ?? [],
    recentPlans: recentPlans ?? [],
  });
}
