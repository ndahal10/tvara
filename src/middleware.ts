import { NextRequest, NextResponse } from "next/server";

// ─── Content-Security-Policy with per-request nonce ───────────────────────────
// This middleware sets a strict Content-Security-Policy (CSP) header on all HTML
//
// The nonce is derived from crypto.randomUUID() (CSPRNG) and base64-encoded to
// produce a URL-safe string without special characters.

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");

  const csp = [
    "default-src 'self'",
    // Next.js hydration scripts use the nonce; no 'unsafe-inline' needed.
    `script-src 'self' 'nonce-${nonce}'`,
    // Firebase Auth (popup/redirect) and Firestore
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com",
    // Firebase Auth popup
    "frame-src 'self' https://*.firebaseapp.com",
    // next/font serves fonts from /_next/static — no external font origin needed
    "font-src 'self'",
    // Self + Google user avatars (profile pictures)
    "img-src 'self' data: https://lh3.googleusercontent.com",
    // Tailwind injects inline styles; style nonces are not yet widely supported
    "style-src 'self' 'unsafe-inline'",
  ].join("; ");

  // Forward the nonce to the server component tree via a request header.
  // Next.js reads x-nonce and attaches it to its internal <script> tags.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);

  return response;
}

export const config = {
  matcher: [
    // Apply to all routes except Next.js internals and static assets, which
    // don't serve HTML and don't need a CSP header.
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
