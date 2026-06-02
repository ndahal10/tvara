import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';

async function getVerifiedAdmin(req: NextRequest): Promise<boolean> {
  const token = req.headers.get('Authorization')?.slice(7);
  if (!token) return false;
  const { data: { user }, error } = await adminClient.auth.getUser(token);
  if (error || !user) return false;
  return user.app_metadata?.is_admin === true;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!await getVerifiedAdmin(req))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const action =
    typeof body === 'object' && body !== null && 'action' in body
      ? String((body as { action: unknown }).action)
      : null;

  if (action !== 'approve' && action !== 'reject') {
    return NextResponse.json({ error: 'action must be "approve" or "reject"' }, { status: 422 });
  }

  const update =
    action === 'approve'
      ? { status: 'approved', approved_at: new Date().toISOString() }
      : { status: 'rejected', approved_at: null };

  const { error } = await adminClient
    .from('waitlist')
    .update(update)
    .eq('id', id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
