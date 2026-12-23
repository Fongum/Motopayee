import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({ ready: false }));
vi.mock('@/lib/legal/details', () => ({ get LEGAL_READY() { return state.ready; } }));
vi.mock('@/lib/auth/server', () => {
  const query = { select: () => query, eq: () => query, order: () => query, limit: async () => ({ data: [] }) };
  return { supabaseAdmin: { from: () => query } };
});

import sitemap from '@/app/sitemap';

const legalPaths = async () =>
  (await sitemap()).map((page) => new URL(page.url).pathname).filter((path) => /privacy|terms/.test(path)).sort();

describe('sitemap and the legal pages', () => {
  beforeEach(() => { state.ready = false; });

  it('leaves the drafts out', async () => {
    expect(await legalPaths()).toEqual([]);
  });

  it('lists both pages in both languages once they are ready', async () => {
    state.ready = true;
    expect(await legalPaths()).toEqual(['/en/privacy', '/en/terms', '/privacy', '/terms']);
  });
});
