import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
import { localizePath } from '@/i18n/routing';

const run = (path: string, init?: { method?: string; headers?: Record<string, string> }) =>
  middleware(new NextRequest(`https://motopayee.com${path}`, init));

const rewrite = (res: Response) => res.headers.get('x-middleware-rewrite');
const locale = (res: Response) => res.headers.get('x-middleware-request-x-mp-locale');

describe('English addresses', () => {
  it('serve the French path in English, keeping the filters', () => {
    const res = run('/en/listings?make=Toyota&zone=A');
    expect(rewrite(res)).toBe('https://motopayee.com/listings?make=Toyota&zone=A');
    expect(locale(res)).toBe('en');
  });

  it('serve the homepage at /en', () => {
    expect(rewrite(run('/en'))).toBe('https://motopayee.com/');
  });

  it('are hidden from search engines until the page is translated', () => {
    for (const path of ['/en', '/en/listings', '/en/listings/abc', '/en/trust']) {
      expect(run(path).headers.get('x-robots-tag')).toBeNull();
    }
    expect(run('/en/me/orders').headers.get('x-robots-tag')).toBe('noindex');
    expect(run('/en/some-untranslated-page').headers.get('x-robots-tag')).toBe('noindex');
  });

  it('cannot reach the API, which would skip the rate limiter', () => {
    for (const path of ['/en/api', '/en/api/auth/login']) {
      const res = run(path, { method: 'POST' });
      expect(res.status).toBe(404);
      expect(rewrite(res)).toBeNull();
    }
  });
});

describe('staff addresses', () => {
  it('follow the worker, defaulting to French', () => {
    expect(locale(run('/admin/leads'))).toBe('fr');
    expect(locale(run('/admin/leads', { headers: { cookie: 'mp_lang=en' } }))).toBe('en');
    expect(locale(run('/mfi', { headers: { cookie: 'mp_lang=xx' } }))).toBe('fr');
  });

  it('have no English twin', () => {
    const res = run('/en/admin/leads?status=due');
    expect(res.headers.get('location')).toBe('https://motopayee.com/admin/leads?status=due');
  });
});

describe('localizePath', () => {
  it.each([
    ['/', '/en'],
    ['/?ref=x', '/en?ref=x'],
    ['/listings/1?a=b', '/en/listings/1?a=b'],
    ['/admin/dashboard', '/admin/dashboard'],
    ['/fielding', '/en/fielding'],
  ])('%s in English is %s', (path, expected) => {
    expect(localizePath(path, 'en')).toBe(expected);
    expect(localizePath(path, 'fr')).toBe(path);
  });
});
