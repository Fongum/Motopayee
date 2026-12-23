/**
 * Everything on /privacy and /terms that only the owner can supply.
 *
 * The two pages stay hidden on the live site, and nothing links to them, until
 * every value below is filled in and a lawyer has approved the text. Previews
 * and local runs always show them, with the gaps marked.
 */
export type LegalText = { fr: string; en: string };
export type LegalValue = string | LegalText | null;

/** Set to true once a lawyer has approved both pages in both languages. */
export const LAWYER_APPROVED = false;

export const LEGAL_DETAILS = {
  /** Registered name and legal form, e.g. "Example SARL". */
  companyName: null,
  address: null,
  /** Trade register number (RCCM). */
  registration: null,
  /** Taxpayer number (NIU). */
  taxNumber: null,
  capital: null,
  email: null,
  phone: null,
  /** Who answers questions about personal data: name or role, email, phone. */
  privacyContact: null,
  /** Country of the Supabase project (Supabase > Project Settings > General). */
  databaseCountry: null,
  /** How long data is kept. */
  keepRefused: null,
  keepCompleted: null,
  keepRequests: null,
  keepInactive: null,
  keepHistory: null,
  /** How quickly a request about personal data is answered. */
  answerTime: null,
  refundFees: null,
  refundHire: null,
  refundImport: null,
  /** City of the courts that settle a dispute. */
  courts: null,
  /** Date both pages take effect. */
  effectiveDate: null,
} satisfies Record<string, LegalValue> as Record<
  | 'companyName' | 'address' | 'registration' | 'taxNumber' | 'capital' | 'email' | 'phone' | 'privacyContact'
  | 'databaseCountry' | 'keepRefused' | 'keepCompleted' | 'keepRequests' | 'keepInactive' | 'keepHistory' | 'answerTime'
  | 'refundFees' | 'refundHire' | 'refundImport' | 'courts' | 'effectiveDate',
  LegalValue
>;

export type LegalKey = keyof typeof LEGAL_DETAILS;

/** What a gap says while the pages are being prepared. */
export const LEGAL_LABELS: Record<LegalKey, LegalText> = {
  companyName: { fr: 'nom de la société et forme juridique', en: 'company name and legal form' },
  address: { fr: 'adresse du siège', en: 'registered address' },
  registration: { fr: 'numéro RCCM', en: 'trade register number (RCCM)' },
  taxNumber: { fr: 'numéro de contribuable (NIU)', en: 'taxpayer number (NIU)' },
  capital: { fr: 'capital social', en: 'share capital' },
  email: { fr: 'adresse email', en: 'email address' },
  phone: { fr: 'numéro de téléphone', en: 'phone number' },
  privacyContact: { fr: 'contact pour les données personnelles', en: 'personal data contact' },
  databaseCountry: { fr: 'pays de la base de données', en: 'country of the database' },
  keepRefused: { fr: 'durée', en: 'period' },
  keepCompleted: { fr: 'durée', en: 'period' },
  keepRequests: { fr: 'durée', en: 'period' },
  keepInactive: { fr: 'durée', en: 'period' },
  keepHistory: { fr: 'durée', en: 'period' },
  answerTime: { fr: 'délai de réponse', en: 'response time' },
  refundFees: { fr: 'règle de remboursement des frais de service', en: 'refund rule for service fees' },
  refundHire: { fr: 'règle d’annulation d’une location', en: 'rental cancellation rule' },
  refundImport: { fr: 'règle de remboursement de l’acompte d’import', en: 'import deposit refund rule' },
  courts: { fr: 'ville du tribunal compétent', en: 'city of the competent court' },
  effectiveDate: { fr: 'date', en: 'date' },
};

const isFilled = (value: LegalValue) =>
  typeof value === 'string' ? value.trim() !== '' : !!value && value.fr.trim() !== '' && value.en.trim() !== '';

export function isLegalReady(details: Record<string, LegalValue>, approved: boolean): boolean {
  return approved && Object.values(details).every(isFilled);
}

/** True once the pages may be public. Links to them depend on it. */
export const LEGAL_READY = isLegalReady(LEGAL_DETAILS, LAWYER_APPROVED);

/** A draft may be read on previews and local runs, never on the live site. */
export function canShowLegal(ready = LEGAL_READY, environment = process.env.VERCEL_ENV): boolean {
  return ready || environment !== 'production';
}
