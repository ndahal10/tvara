import { NextRequest } from 'next/server';

interface Entry { count: number; resetAt: number }

const store = new Map<string, Entry>();
let callCount = 0;

function cleanup() {
  if (++callCount % 100 !== 0) return;
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

export function getClientIp(req: NextRequest): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
}

// Returns true if the request is allowed, false if the limit has been hit.
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  cleanup();
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= limit) return false;

  entry.count++;
  return true;
}
