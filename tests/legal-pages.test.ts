import { describe, it, expect } from 'vitest';
import { LEGAL_CONTENT, tokensIn, type LegalBlock, type LegalPage } from '@/lib/legal/content';
import { LAWYER_APPROVED, LEGAL_DETAILS, LEGAL_LABELS, LEGAL_READY, canShowLegal, isLegalReady } from '@/lib/legal/details';

const texts = (block: LegalBlock): string[] =>
  typeof block === 'string' ? [block] : 'list' in block ? block.list : [...block.table.head, ...block.table.rows.flat()];
const all = (page: LegalPage) => page.sections.flatMap((s) => s.body.flatMap(texts));
const shape = (page: LegalPage) =>
  page.sections.map((s) => [s.id, s.body.map((b) => (typeof b === 'string' ? tokensIn(b) : [Object.keys(b)[0], texts(b).map(tokensIn)]))]);

describe('privacy and terms', () => {
  it.each(['privacy', 'terms'] as const)('%s says the same in French and English', (name) => {
    expect(LEGAL_CONTENT[name].fr.sections.length).toBeGreaterThan(10);
    expect(shape(LEGAL_CONTENT[name].en)).toEqual(shape(LEGAL_CONTENT[name].fr));
  });

  it('uses every detail, and only details that exist', () => {
    const used = new Set(Object.values(LEGAL_CONTENT).flatMap((page) => all(page.fr).flatMap(tokensIn)));
    expect(Array.from(used).sort()).toEqual(Object.keys(LEGAL_DETAILS).sort());
    expect(Object.keys(LEGAL_LABELS).sort()).toEqual(Object.keys(LEGAL_DETAILS).sort());
  });

  it('promises no guarantee', () => {
    const text = Object.values(LEGAL_CONTENT).flatMap((page) => [...all(page.fr), ...all(page.en)]).join('\n');
    expect(text).not.toMatch(/garanti|guarantee|sans risque|risk[- ]free/i);
  });

  it('stays off the live site while anything is missing or unapproved', () => {
    const full = Object.fromEntries(Object.keys(LEGAL_DETAILS).map((k) => [k, 'x']));
    expect(isLegalReady(full, true)).toBe(true);
    expect(isLegalReady(full, false)).toBe(false);
    expect(isLegalReady({ ...full, address: null }, true)).toBe(false);
    expect(isLegalReady({ ...full, address: { fr: 'x', en: ' ' } }, true)).toBe(false);
    expect(canShowLegal(false, 'production')).toBe(false);
    expect(canShowLegal(false, 'preview')).toBe(true);
    expect(canShowLegal(true, 'production')).toBe(true);
    expect(LEGAL_READY).toBe(isLegalReady(LEGAL_DETAILS, LAWYER_APPROVED));
  });
});
