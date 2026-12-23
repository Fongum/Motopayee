import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * docs/trust-verification-policy.md carries a "Claims MotoPayee Must Avoid"
 * list, and /trust publishes it: that page tells visitors MotoPayee does *not*
 * say all vehicles are verified or inspected.
 *
 * The marketing copy said the opposite. /listings read "Tous nos véhicules sont
 * inspectés, vérifiés et prêts à financer" and the homepage said "chaque
 * véhicule est inspecté, chaque document vérifié" — so two public pages
 * contradicted each other on the platform's central promise, and the one making
 * the stronger claim was the one that was wrong.
 *
 * These patterns are deliberately narrow. A broad search for "vérifié" would
 * catch the honest per-listing labels, which are exactly what the policy asks
 * for ("verified where marked").
 */

const APP = join(process.cwd(), 'app');

/** Public pages: anything outside the staff and account areas. */
const STAFF_OR_PRIVATE = ['admin', 'mfi', 'inspector', 'field', 'me', 'api'];

function publicPages(dir = APP, rel = ''): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (rel === '' && STAFF_OR_PRIVATE.includes(e.name)) continue;
      out.push(...publicPages(join(dir, e.name), `${rel}/${e.name}`));
    } else if (/^page\.tsx$/.test(e.name) || /^layout\.tsx$/.test(e.name)) {
      out.push(join(dir, e.name));
    }
  }
  return out;
}

/** Each is a claim the policy forbids, written as it would appear in French. */
const FORBIDDEN: Array<{ label: string; re: RegExp }> = [
  { label: 'all vehicles are verified', re: /tous\s+(?:les|nos)\s+v[ée]hicules\s+sont\s+v[ée]rifi/i },
  { label: 'all vehicles are inspected', re: /tous\s+(?:les|nos)\s+v[ée]hicules\s+sont\s+inspect/i },
  { label: 'all listings inspected and verified', re: /tous\s+(?:les|nos)\s+v[ée]hicules\s+sont\s+inspect[ée]s,\s*v[ée]rifi/i },
  { label: 'every vehicle is inspected', re: /chaque\s+v[ée]hicule\s+est\s+inspect/i },
  { label: 'every document is verified', re: /chaque\s+document\s+(?:est\s+)?v[ée]rifi/i },
  { label: 'financing guaranteed', re: /financement\s+(?:est\s+)?garanti/i },
  { label: 'MotoPayee guarantees the transaction', re: /MotoPayee\s+garantit\s+la\s+transaction/i },
  { label: 'no risk', re: /sans\s+risque/i },
  { label: 'cheapest in Cameroon', re: /moins\s+chers?\s+(?:du|au)\s+Cameroun/i },
  { label: 'all sellers are trusted', re: /tous\s+(?:les|nos)\s+vendeurs\s+sont\s+(?:de\s+confiance|fiables)/i },
  { label: 'deposits protected by MotoPayee', re: /cautions?\s+(?:sont\s+)?(?:prot[ée]g|garanti)/i },
  { label: 'MotoPayee is the lender', re: /MotoPayee\s+(?:est\s+)?(?:le\s+)?pr[êe]teur/i },
  { label: 'number one marketplace', re: /(?:marketplace|plateforme)[^.\n]{0,40}(?:#1\b|n[°o]\s*1\b|num[ée]ro\s*1)/i },
];

/** The same claims in English, checked against messages/en.json. */
const FORBIDDEN_EN: Array<{ label: string; re: RegExp }> = [
  { label: 'all vehicles are verified or inspected', re: /(?:all|every|each)\s+(?:our\s+|of our\s+)?(?:vehicles?|cars?)\s+(?:is|are|has been|have been)\s+(?:fully\s+)?(?:verified|inspected)/i },
  { label: 'every document is verified', re: /(?:all|every|each)\s+documents?\s+(?:is|are)\s+(?:verified|checked)/i },
  { label: 'financing guaranteed', re: /guaranteed\s+(?:financing|approval|loan)|financing\s+(?:is\s+)?guaranteed/i },
  { label: 'MotoPayee guarantees the transaction', re: /MotoPayee\s+guarantees/i },
  { label: 'no risk', re: /risk[- ]free|no\s+risk|without\s+risk/i },
  { label: 'cheapest in Cameroon', re: /cheapest/i },
  { label: 'all sellers are trusted', re: /(?:all|every)\s+(?:our\s+)?sellers?\s+(?:is|are)\s+(?:trusted|reliable)/i },
  { label: 'deposits protected by MotoPayee', re: /deposits?\s+(?:is|are)\s+(?:protected|guaranteed)/i },
  { label: 'MotoPayee is the lender', re: /MotoPayee\s+(?:is\s+(?:the|a)\s+lender|lends)/i },
  { label: 'number one marketplace', re: /(?:#1|no\.?\s*1|number\s+one)\b/i },
];

const messages = (locale: string) =>
  JSON.parse(readFileSync(join(process.cwd(), 'messages', `${locale}.json`), 'utf8')) as Record<string, Record<string, string>>;

/** The claims /trust quotes under "What MotoPayee does not promise". */
const DISOWNED_KEYS = [
  'everyVehicleIsVerified', 'everyVehicleIsInspected', 'financingIsGuaranteed',
  'motopayeeGuaranteesTheTransaction', 'noRisk',
];

describe('translated text', () => {
  it.each([['fr', FORBIDDEN], ['en', FORBIDDEN_EN]] as const)('makes none of the forbidden claims in %s', (locale, rules) => {
    // One message per line. The page checks below cannot see text that lives here.
    const lines = readFileSync(join(process.cwd(), 'messages', `${locale}.json`), 'utf8').split('\n');
    const quoted = DISOWNED_KEYS.map((key) => `"${key}": ${JSON.stringify(messages(locale).TrustPage[key])}`);
    const offences = lines.filter((line) => !quoted.some((q) => line.includes(q))).flatMap((line) => rules.filter(({ re }) => re.test(line)).map(({ label }) => `${label}: ${line.trim()}`));
    expect(offences).toEqual([]);
  });

  it('recognises the claims in English', () => {
    expect(FORBIDDEN_EN.some(({ re }) => re.test('Every vehicle is inspected'))).toBe(true);
    expect(FORBIDDEN_EN.some(({ re }) => re.test('Guaranteed financing'))).toBe(true);
  });
});

const PAGES = publicPages();

describe('public pages', () => {
  it('finds the public pages', () => {
    // Non-vacuity: an empty list would make every check below pass.
    expect(PAGES.length).toBeGreaterThan(10);
    expect(PAGES.some((p) => p.endsWith(join('app', 'page.tsx')))).toBe(true);
  });

  it('makes none of the claims the policy forbids', () => {
    const offences: string[] = [];
    for (const file of PAGES) {
      const src = readFileSync(file, 'utf8');
      // /trust quotes the forbidden claims in order to disown them.
      if (file.includes(`${join('app', 'trust')}`)) continue;
      for (const { label, re } of FORBIDDEN) {
        if (re.test(src)) {
          offences.push(`${file.replace(process.cwd(), '').replace(/\\/g, '/')}: ${label}`);
        }
      }
    }
    expect(offences).toEqual([]);
  });
});

describe('the policy and /trust still agree', () => {
  it('keeps the forbidden list in the policy', () => {
    const policy = readFileSync(join(process.cwd(), 'docs', 'trust-verification-policy.md'), 'utf8');
    expect(policy).toContain('## Claims MotoPayee Must Avoid');
    expect(policy).toContain('Every car is verified.');
  });

  it('keeps /trust disowning them publicly', () => {
    const trust = readFileSync(join(APP, 'trust', 'page.tsx'), 'utf8');
    // Quoted only inside the list of claims MotoPayee does not make.
    const list = trust.match(/const (\w+) = \[([^\]]*everyVehicleIsVerified[^\]]*)\]/);
    expect(list).not.toBeNull();
    for (const key of DISOWNED_KEYS) expect(list![2]).toContain(`t('${key}')`);
    const heading = trust.indexOf("t('whatMotopayeeDoesNotPromise')");
    expect(heading).toBeGreaterThan(0);
    expect(trust.indexOf(`${list![1]}.map`)).toBeGreaterThan(heading);

    expect(messages('fr').TrustPage.everyVehicleIsVerified).toBe('Tous les véhicules sont vérifiés.');
    expect(Object.values(messages('fr').TrustPage).join(' ')).toContain('ne promettons pas');
    expect(Object.values(messages('en').TrustPage).join(' ')).toContain('do not promise');
  });
});

describe('rating badge is not dressed as a trust label', () => {
  // Only the policy's labels may use trust wording. The rating-based seller
  // badge used to say "Vendeur de confiance", next to the policy's
  // "Concessionnaire de confiance", for something MotoPayee never checks.
  it('does not call a well-rated seller "de confiance"', () => {
    const src = readFileSync(join(process.cwd(), 'app', '(components)', 'SellerTrustBadge.tsx'), 'utf8');
    expect(src).toContain("t('wellRated')");
    expect(messages('fr').Shared.wellRated).toBe('Bien noté');
    expect(messages('en').Shared.wellRated).toBe('Well rated');
  });
});
