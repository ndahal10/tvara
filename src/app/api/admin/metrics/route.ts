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

interface RawMetric {
  timestamp: string;
  response_time: number;
  error_message: string | null;
}

function bucketByHour(rows: RawMetric[]) {
  // Build a map keyed by "YYYY-MM-DDTHH:00" for each of the last 24 hours.
  const buckets = new Map<string, { total: number; count: number; errors: number }>();

  for (let i = 23; i >= 0; i--) {
    const d = new Date(Date.now() - i * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    buckets.set(d.toISOString(), { total: 0, count: 0, errors: 0 });
  }

  for (const row of rows) {
    const d = new Date(row.timestamp);
    d.setMinutes(0, 0, 0);
    const key = d.toISOString();
    const b = buckets.get(key) ?? { total: 0, count: 0, errors: 0 };
    b.total += row.response_time;
    b.count += 1;
    if (row.error_message) b.errors += 1;
    buckets.set(key, b);
  }

  return Array.from(buckets.entries()).map(([hour, b]) => ({
    hour,
    avgResponseTime: b.count > 0 ? Math.round(b.total / b.count) : 0,
    totalRequests: b.count,
    errorRate: b.count > 0 ? parseFloat(((b.errors / b.count) * 100).toFixed(1)) : 0,
  }));
}

export async function GET(req: NextRequest) {
  if (!await getVerifiedAdmin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [{ data: recent }, { data: last24h }] = await Promise.all([
    adminClient
      .from('request_metrics')
      .select('id, route, method, status_code, response_time, timestamp, error_message')
      .order('timestamp', { ascending: false })
      .limit(100),
    adminClient
      .from('request_metrics')
      .select('timestamp, response_time, error_message')
      .gte('timestamp', since24h)
      .order('timestamp', { ascending: true }),
  ]);

  return NextResponse.json({
    recent: recent ?? [],
    hourly: bucketByHour(last24h ?? []),
  });
}
