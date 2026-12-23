import { useTranslations } from 'next-intl';
import Link from '@/i18n/Link';

export default function NotFound() {
  const t = useTranslations();
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md text-center">
        <p className="text-sm font-semibold text-brand-green">404</p>
        <h1 className="mt-3 text-2xl font-semibold text-brand-navy">{t('Errors.notFoundTitle')}</h1>
        <p className="mb-6 mt-2 text-sm text-slate-600">{t('Errors.notFoundText')}</p>
        <Link href="/" className="inline-flex rounded-lg bg-brand-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-navy-dark">
          {t('Common.home')}
        </Link>
      </div>
    </main>
  );
}
