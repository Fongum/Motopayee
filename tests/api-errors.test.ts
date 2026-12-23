import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { API_ERROR_KEYS, findApiError } from '@/lib/api-errors';
import { checkPayable } from '@/lib/import-payment-types';

const ROOT = process.cwd();
const STAFF_ONLY = /[\\/]app[\\/]api[\\/](admin|mfi|inspector|field|cron)[\\/]/;

const routes = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return routes(path);
    return name === 'route.ts' && !STAFF_ONLY.test(path) ? [path] : [];
  });

const FILES = [
  ...routes(join(ROOT, 'app', 'api')),
  ...['auth/middleware.ts', 'auth/server.ts', 'rate-limit-edge.ts', 'mobilemoney.ts'].map((f) => join(ROOT, 'lib', f)),
];

/** Error text written in a file, with ${...} replaced by a number. */
function errorTexts(src: string): string[] {
  const text = /(['"`])((?:\\.|(?!\1).)+)\1/.source;
  const found = [
    ...src.matchAll(new RegExp(`\\b(?:error|reason): ${text}`, 'g')),
    ...src.matchAll(new RegExp(`\\?\\? ${text} \\}`, 'g')),
    ...src.matchAll(new RegExp(`parse(?:Body|Query)\\([^()]*, request, ${text}`, 'g')),
  ].map((m) => m[2]);
  return found.map((t) => t.replace(/\$\{[^}]*\}+/g, '7').replace(/\\'/g, "'"));
}

describe('errors shown to customers', () => {
  it('finds the routes and their text', () => {
    // Non-vacuity: with nothing scanned, the next test would always pass.
    expect(FILES.length).toBeGreaterThan(40);
    expect(FILES.flatMap((f) => errorTexts(readFileSync(f, 'utf8'))).length).toBeGreaterThan(120);
  });

  it('all have a translation', () => {
    const missing = FILES.flatMap((file) =>
      errorTexts(readFileSync(file, 'utf8'))
        .filter((text) => !findApiError(text))
        .map((text) => `${file.replace(ROOT, '')}: ${text}`),
    );
    expect(missing).toEqual([]);
  });

  it('match the messages in both languages', () => {
    for (const locale of ['fr', 'en']) {
      const messages = JSON.parse(readFileSync(join(ROOT, 'messages', `${locale}.json`), 'utf8'));
      expect(Object.keys(messages.ApiErrors).sort()).toEqual([...API_ERROR_KEYS].sort());
    }
  });

  it('keeps the changing part', () => {
    expect(findApiError('Minimum hire period is 3 days')).toEqual({ key: 'minDays', value: '3' });
    expect(findApiError('Champs manquants: make, zone')).toEqual({ key: 'rowMissing', value: 'make, zone' });
  });

  it('does not pass database messages through', () => {
    expect(findApiError('duplicate key value violates unique constraint "x"')).toBeNull();
    expect(findApiError(undefined)).toBeNull();
  });

  it('covers what checkPayable answers', () => {
    const wrongStage = checkPayable('purchase_balance', { status: 'purchased' });
    const noAmount = checkPayable('purchase_balance', { status: 'deposit_paid', purchase_amount_due: 0 });
    expect(wrongStage.ok || findApiError(wrongStage.error)?.key).toBe('paymentWrongStage');
    expect(noAmount.ok || findApiError(noAmount.error)?.key).toBe('amountNotSet');
  });
});
