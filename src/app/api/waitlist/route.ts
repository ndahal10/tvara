import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { z } from 'zod';

const WaitlistSchema = z.object({
  name:   z.string().min(1, 'Name is required').max(100),
  email:  z.string().email('Invalid email address'),
  reason: z.string().min(10, 'Tell us a bit more (at least 10 characters)').max(1000),
});

export async function POST(req: NextRequest) {
  // 3 submissions per IP per hour — prevents bulk fake signups
  if (!checkRateLimit(`waitlist:${getClientIp(req)}`, 3, 60 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many requests — try again later.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = WaitlistSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: result.error.issues },
      { status: 422 }
    );
  }

  const { name, email, reason } = result.data;

  // Check for duplicate email
  const { data: existing } = await adminClient
    .from('waitlist')
    .select('id, status')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    const msg =
      existing.status === 'approved'
        ? 'This email has already been approved. Go ahead and sign up!'
        : 'This email is already on the waitlist.';
    return NextResponse.json({ error: msg }, { status: 409 });
  }

  const { error } = await adminClient
    .from('waitlist')
    .insert({ name, email, reason });

  if (error) {
    console.error('[waitlist] insert failed:', error.message);
    return NextResponse.json({ error: 'Failed to submit. Please try again.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
