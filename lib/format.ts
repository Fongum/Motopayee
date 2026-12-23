import type { AppLocale } from '@/i18n/routing';

/** Prices, numbers and dates in the reader's language. */

const TAG: Record<AppLocale, string> = { fr: 'fr-FR', en: 'en-GB' };

export function formatNumber(n: number, locale: AppLocale, options?: Intl.NumberFormatOptions): string {
  return n.toLocaleString(TAG[locale], options);
}

/** "5 000 000 FCFA" / "5,000,000 FCFA" */
export function formatXAF(amount: number, locale: AppLocale): string {
  return `${formatNumber(amount, locale, { maximumFractionDigits: 0 })}\u00a0FCFA`;
}

/** Short form for cards: "4,5 M FCFA" / "4.5M FCFA". Below a million, the full price. */
export function formatXAFShort(amount: number, locale: AppLocale): string {
  if (amount < 1_000_000) return formatXAF(amount, locale);
  const millions = formatNumber(amount / 1_000_000, locale, { maximumFractionDigits: 1 });
  return locale === 'fr' ? `${millions}\u00a0M\u00a0FCFA` : `${millions}M\u00a0FCFA`;
}

export function formatDate(value: string | Date, locale: AppLocale, options?: Intl.DateTimeFormatOptions): string {
  return new Date(value).toLocaleDateString(TAG[locale], { timeZone: 'Africa/Douala', ...options });
}

export function formatTime(value: string | Date, locale: AppLocale): string {
  return new Date(value).toLocaleTimeString(TAG[locale], { timeZone: 'Africa/Douala', hour: '2-digit', minute: '2-digit' });
}
