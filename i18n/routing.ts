import { defineRouting } from 'next-intl/routing';

/**
 * French lives at the bare URL (/listings), English under /en (/en/listings).
 *
 * There is no [locale] folder: middleware.ts strips /en and passes the language
 * to the page in LOCALE_HEADER. Never redirect on Accept-Language — French is
 * the default and people switch themselves.
 */
export const routing = defineRouting({
  locales: ['fr', 'en'],
  defaultLocale: 'fr',
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
});

export type AppLocale = (typeof routing.locales)[number];

export const LOCALE_HEADER = 'x-mp-locale';

/** Remembers a worker's language. Only the staff areas read it. */
export const LANGUAGE_COOKIE = 'mp_lang';
export const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isAppLocale(value: unknown): value is AppLocale {
  return value === 'fr' || value === 'en';
}

/** Staff areas have one URL each; their language follows the worker, not the address. */
const STAFF_AREAS = ['/admin', '/mfi', '/inspector', '/field'];

export function isStaffPath(path: string): boolean {
  return STAFF_AREAS.some((area) => path === area || path.startsWith(`${area}/`) || path.startsWith(`${area}?`));
}

/** The address of an internal path in the given language. */
export function localizePath(path: string, locale: AppLocale): string {
  if (locale === 'fr' || isStaffPath(path)) return path;
  return path === '/' ? '/en' : path.startsWith('/?') ? `/en${path.slice(1)}` : `/en${path}`;
}

/**
 * Pages whose English is finished. Any other /en page still shows some French,
 * so middleware marks it noindex. Add a path here when its text is translated.
 */
const ENGLISH_READY = [
  '/', '/listings', '/hire', '/imports', '/imports/request', '/sell', '/apply', '/calculator', '/compare',
  '/inspection', '/dealers', '/rental-partners', '/finance-partners', '/trust', '/login', '/register', '/forgot-password',
];
const ENGLISH_READY_DETAIL = /^\/(listings|hire|imports\/offers)\/[^/]+$/;

export function isEnglishReady(path: string): boolean {
  return ENGLISH_READY.includes(path) || ENGLISH_READY_DETAIL.test(path);
}
