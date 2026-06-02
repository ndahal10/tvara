import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';

async function getVerifiedAdmin(req: NextRequest): Promise<boolean> {
  const token = req.headers.get('Authorization')?.slice(7);
  if (!token) return false;
  const { data: { user }, error } = await adminClient.auth.getUser(token);
  if (error || !user) return false;
  return user.app_metadata?.is_admin === true;
}

export async function GET(req: NextRequest) {
  if (!await getVerifiedAdmin(req))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status'); // optional filter

  let query = adminClient
    .from('waitlist')
    .select('id, name, email, reason, status, created_at, approved_at')
    .order('created_at', { ascending: false });

  if (status && ['pending', 'approved', 'rejected'].includes(status)) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ entries: data });
}
