'use client';

import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { localizePath } from '@/i18n/routing';

export default function ListingError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('ListingsForm');
  const locale = useLocale();
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">{t('weCouldNotLoadThis')}</h1>
        <p className="text-sm text-slate-500 mb-6">
          {error.message || t('somethingWentWrongWhileLoading')}
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={reset} className="bg-brand-navy text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-brand-navy-dark transition text-sm">
            {t('tryAgain')}
          </button>
          {/* Not a <Link>: a full page load clears whatever state broke this page */}
          <a href={localizePath('/listings', locale)} className="border border-slate-300 text-slate-700 font-medium px-5 py-2.5 rounded-lg hover:bg-slate-50 transition text-sm">
            {t('allListings')}
          </a>
        </div>
      </div>
    </div>
  );
}
