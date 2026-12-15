import { NextResponse, type NextRequest } from 'next/server';

/**
 * Per-request security headers, including a nonce-based Content-Security-Policy.
 *
 * The CSP has to be built here rather than in `next.config.mjs` because the
 * nonce changes on every request. Next.js picks the nonce out of the
 * `Content-Security-Policy` request header and applies it to its own script
 * tags, which is why the policy is set on the request as well as the response.
 *
 * Nothing here loads a third-party script — the policy simply makes that a rule
 * rather than a promise. See the README for how to verify it.
 */

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export function middleware(request: NextRequest): NextResponse {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');

  const policy = [
    "default-src 'self'",
    // `strict-dynamic` lets Next's own loader load the chunks it needs while
    // still refusing anything injected into the page.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${IS_PRODUCTION ? '' : " 'unsafe-eval'"}`,
    // Inline styles are unavoidable: Recharts sets them on its elements.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // Local development is served over http, so upgrading would break it.
    ...(IS_PRODUCTION ? ['upgrade-insecure-requests'] : []),
  ]
    .join('; ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', policy);
  if (IS_PRODUCTION) {
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  return response;
}

export const config = {
  // Skip the assets that never render HTML, and the service worker itself.
  matcher: [
    '/((?!api|_next/static|_next/image|icons|manifest.webmanifest|sw.js|favicon.ico).*)',
  ],
};
