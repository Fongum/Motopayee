import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { rateLimit, getClientId, tooManyRequests } from '@/lib/rate-limit-edge';
import {
  isAppLocale, isEnglishReady, isStaffPath, LANGUAGE_COOKIE, LOCALE_HEADER, routing, type AppLocale,
} from '@/i18n/routing';

/**
 * Two jobs: a safety-net rate limiter for the API, and choosing the language.
 *
 * Rate limiter: throttles all state-changing requests (POST/PUT/PATCH/DELETE)
 * under /api by client IP. Individual sensitive routes (e.g. auth) apply their
 * own stricter limits on top of this. Read requests are not throttled here.
 *
 * Deliberately the in-memory limiter, not the Upstash-backed one in
 * lib/rate-limit.ts — this file runs on Vercel's Edge Runtime, which cannot
 * load that module. See lib/rate-limit-edge.ts's header comment.
 */
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const GLOBAL_MAX_WRITES = 60; // per IP
const WINDOW_MS = 60_000;

function limitWrites(request: NextRequest) {
  if (!MUTATING_METHODS.has(request.method)) return NextResponse.next();

  const ip = getClientId(request);
  const result = rateLimit(`api:${ip}`, GLOBAL_MAX_WRITES, WINDOW_MS);
  if (!result.allowed) return tooManyRequests(result.resetAt);

  return NextResponse.next();
}

function withLocale(request: NextRequest, locale: AppLocale): Headers {
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  return headers;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/api' || pathname.startsWith('/api/')) return limitWrites(request);

  if (isStaffPath(pathname)) {
    const saved = request.cookies.get(LANGUAGE_COOKIE)?.value;
    const locale = isAppLocale(saved) ? saved : routing.defaultLocale;
    return NextResponse.next({ request: { headers: withLocale(request, locale) } });
  }

  // Everything else in the matcher is /en or /en/...: serve the same page in English.
  const path = pathname.slice('/en'.length) || '/';
  const url = request.nextUrl.clone();
  url.pathname = path;

  if (isStaffPath(path)) return NextResponse.redirect(url);
  // Rewriting /en/api/* would reach the API without passing the limiter above.
  if (path === '/api' || path.startsWith('/api/')) return new NextResponse(null, { status: 404 });

  const response = NextResponse.rewrite(url, { request: { headers: withLocale(request, 'en') } });
  if (!isEnglishReady(path)) response.headers.set('X-Robots-Tag', 'noindex');
  return response;
}

// French public pages are not listed, so they skip middleware entirely.
export const config = {
  matcher: [
    '/api/:path*',
    '/en',
    '/en/:path*',
    '/admin/:path*',
    '/mfi/:path*',
    '/inspector/:path*',
    '/field/:path*',
  ],
};
