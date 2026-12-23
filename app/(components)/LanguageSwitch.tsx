'use client';

import { useLocale, useTranslations } from 'next-intl';
import { usePathname } from '@/i18n/navigation';
import { LANGUAGE_COOKIE, LANGUAGE_COOKIE_MAX_AGE, localizePath, type AppLocale } from '@/i18n/routing';

const OPTIONS: { locale: AppLocale; short: string; name: string }[] = [
  { locale: 'fr', short: 'FR', name: 'Français' },
  { locale: 'en', short: 'EN', name: 'English' },
];

/** FR | EN. Stays on the same page and saves the choice for signed-in people. */
export default function LanguageSwitch({ signedIn }: { signedIn: boolean }) {
  const current = useLocale();
  const pathname = usePathname();
  const t = useTranslations('Nav');

  function choose(e: React.MouseEvent<HTMLAnchorElement>, locale: AppLocale) {
    document.cookie = `${LANGUAGE_COOKIE}=${locale}; path=/; max-age=${LANGUAGE_COOKIE_MAX_AGE}; samesite=lax`;
    if (signedIn) {
      fetch('/api/auth/language', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: locale }),
        keepalive: true,
      }).catch(() => {});
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    // A full load, because the language is set in the root layout. The href has
    // no query string, so keep filters here.
    e.preventDefault();
    window.location.assign(localizePath(pathname, locale) + window.location.search);
  }

  return (
    <div role="group" translate="no" aria-label={t('language')} className="inline-flex items-center rounded-lg border border-slate-200 p-0.5 text-xs font-semibold">
      {OPTIONS.map(({ locale, short, name }) => (
        <a
          key={locale}
          href={localizePath(pathname, locale)}
          hrefLang={locale}
          lang={locale}
          aria-label={name}
          aria-current={locale === current ? 'true' : undefined}
          onClick={(e) => choose(e, locale)}
          className={`rounded-md px-2 py-1.5 transition-colors ${
            locale === current ? 'bg-brand-navy text-white' : 'text-slate-500 hover:text-brand-navy'
          }`}
        >
          {short}
        </a>
      ))}
    </div>
  );
}
