import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import fr from '@/messages/fr.json';
import en from '@/messages/en.json';

/**
 * When the query fails, the number of vehicles is unknown, not zero.
 * During the 2026-12-26 database outage the filter bar said "0 véhicule"
 * directly above "Recherche momentanément indisponible".
 */

vi.stubGlobal('React', React);
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/',
}));
vi.mock('@/i18n/navigation', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/',
}));
vi.mock('@/app/(components)/SaveSearchButton', () => ({ default: () => null }));

const PAGES = ['listings', 'hire'] as const;

async function render(page: (typeof PAGES)[number], locale: 'fr' | 'en', total: number | null) {
  const { default: Filters } = page === 'listings'
    ? await import('@/app/listings/SearchFilters')
    : await import('@/app/hire/SearchFilters');
  const html = renderToStaticMarkup(
    React.createElement(
      NextIntlClientProvider,
      { locale, messages: locale === 'fr' ? fr : en, timeZone: 'Africa/Douala' } as never,
      React.createElement(Filters, { total }),
    ),
  );
  return html.replace(/<[^>]*>/g, '');
}

describe.each(PAGES)('/%s filter bar', (page) => {
  it.each(['fr', 'en'] as const)('shows the count only when it is known (%s)', async (locale) => {
    const count = /\d+ (véhicule|vehicle)/;
    expect(await render(page, locale, 3)).toMatch(/3 (véhicules|vehicles)/);
    expect(await render(page, locale, 0)).toMatch(count);
    expect(await render(page, locale, null)).not.toMatch(count);
  });

  it('is told the count is unknown when the query failed', () => {
    expect(readFileSync(`app/${page}/page.tsx`, 'utf8')).toMatch(/total=\{failed \? null : total\}/);
  });
});
