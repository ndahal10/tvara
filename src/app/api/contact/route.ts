import { NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';
import { sanitizeUserText } from '@/lib/sanitize';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { z } from 'zod';

const ContactSchema = z.object({
  name:    z.string().min(1).max(100),
  email:   z.string().email(),
  message: z.string().min(1).max(5000),
});

export async function POST(req: NextRequest) {
  // 5 submissions per IP per hour
  if (!checkRateLimit(`contact:${getClientIp(req)}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ error: 'Too many requests — try again later.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = ContactSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      { error: 'Validation failed', issues: result.error.issues },
      { status: 422 }
    );
  }

  const { error } = await adminClient
    .from('contact_messages')
    .insert({ ...result.data, message: sanitizeUserText(result.data.message) });

  if (error) {
    console.error('[contact] insert failed:', error.message);
    return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
