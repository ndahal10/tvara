import { NextRequest, NextResponse } from "next/server";

export function middleware(_request: NextRequest) {
  const csp = [
    "default-src 'self'",
    // 'unsafe-inline' is required because Next.js injects inline hydration
    // scripts that cannot be nonce-tagged without reading headers() in layout.
    "script-src 'self' 'unsafe-inline' https://apis.google.com",
    // Firebase Auth and Firestore network requests
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com",
    // Firebase Auth popup and Google OAuth iframe
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
    "font-src 'self'",
    "img-src 'self' data: https://lh3.googleusercontent.com",
    "style-src 'self' 'unsafe-inline'",
    "frame-ancestors 'self' https://*.vercel.app",
  ].join("; ");

  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", csp);

  return response;
}

export const config = {
  matcher: [
    // Apply to all routes except Next.js internals and static assets, which
    // don't serve HTML and don't need a CSP header.
    "/((?!_next/static|_next/image|favicon.ico|api/).*)",
  ],
};
