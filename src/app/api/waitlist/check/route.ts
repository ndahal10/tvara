import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';

// POST /api/waitlist/check
// Body: { email }
// Returns: { status: 'approved' | 'pending' | 'rejected' | 'not_found' }
// Used by signin.tsx before allowing signup to gate access.
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const email = typeof body === 'object' && body !== null && 'email' in body
    ? String((body as { email: unknown }).email).toLowerCase().trim()
    : null;

  if (!email) {
    return NextResponse.json({ error: 'Email required' }, { status: 400 });
  }

  const { data } = await adminClient
    .from('waitlist')
    .select('status')
    .eq('email', email)
    .maybeSingle();

  return NextResponse.json({ status: data?.status ?? 'not_found' });
}
