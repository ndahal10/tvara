import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

// POST /api/waitlist/check
// Body: { email }
// Returns: { status: 'approved' | 'pending' | 'rejected' | 'not_found' }
// Used by signin.tsx before allowing signup to gate access.
// Note: intentionally unauthenticated — the signin flow calls it before the
// user has a session. Rate-limited to prevent email enumeration at scale.
export async function POST(req: NextRequest) {
  // 20 checks per IP per hour — generous for legitimate use, limits bulk enumeration
  if (!checkRateLimit(`waitlist-check:${getClientIp(req)}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many requests — try again later.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const raw = typeof body === 'object' && body !== null && 'email' in body
    ? String((body as { email: unknown }).email).toLowerCase().trim()
    : null;

  // Basic format guard before hitting the DB
  if (!raw || !raw.includes('@') || raw.length > 254) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 });
  }
  const email = raw;

  const { data } = await adminClient
    .from('waitlist')
    .select('status')
    .eq('email', email)
    .maybeSingle();

  return NextResponse.json({ status: data?.status ?? 'not_found' });
}
