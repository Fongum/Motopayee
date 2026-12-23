import { describe, it, expect } from 'vitest';
import { formatDate, formatXAF, formatXAFShort } from './format';

// Intl separates French thousands with a narrow no-break space.
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ');

describe('format', () => {
  it('writes prices the way each language does', () => {
    expect(plain(formatXAF(5_250_000, 'fr'))).toBe('5 250 000 FCFA');
    expect(plain(formatXAF(5_250_000, 'en'))).toBe('5,250,000 FCFA');
    expect(plain(formatXAFShort(4_500_000, 'fr'))).toBe('4,5 M FCFA');
    expect(plain(formatXAFShort(4_500_000, 'en'))).toBe('4.5M FCFA');
    expect(plain(formatXAFShort(25_000, 'en'))).toBe('25,000 FCFA');
  });

  it('uses the date in Cameroon, whatever the server time zone', () => {
    expect(formatDate('2026-12-23T23:30:00Z', 'fr')).toBe('24/12/2026');
  });
});
