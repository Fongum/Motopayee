import { describe, it, expect } from 'vitest';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';

/** Both languages must say the same things: a key in one file only is a hole in the site. */

function flatten(value: unknown, prefix = ''): [string, string][] {
  if (typeof value === 'string') return [[prefix, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k));
}

const french = new Map(flatten(fr));
const english = new Map(flatten(en));
const placeholders = (text: string) => Array.from(text.matchAll(/\{\s*(\w+)/g), (m) => m[1]).sort();

describe('messages', () => {
  it('have the same keys in French and English', () => {
    expect(french.size).toBeGreaterThan(100);
    expect(Array.from(french.keys()).filter((k) => !english.has(k)), 'missing in en.json').toEqual([]);
    expect(Array.from(english.keys()).filter((k) => !french.has(k)), 'missing in fr.json').toEqual([]);
  });

  it('are never empty', () => {
    const empty = [...Array.from(french), ...Array.from(english)].filter(([, text]) => !text.trim()).map(([k]) => k);
    expect(empty).toEqual([]);
  });

  it('use the same placeholders', () => {
    const different = Array.from(french).filter(
      ([k, text]) => JSON.stringify(placeholders(text)) !== JSON.stringify(placeholders(english.get(k) ?? ''))
    );
    expect(different.map(([k]) => k)).toEqual([]);
  });
});
