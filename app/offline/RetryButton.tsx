'use client';

import { useTranslations } from 'next-intl';

export default function RetryButton() {
  const t = useTranslations('Common');
  return (
    <button
      onClick={() => window.location.reload()}
      className="bg-brand-navy text-white font-semibold px-6 py-3 rounded-lg hover:bg-brand-navy-dark transition"
    >
      {t('retry')}
    </button>
  );
}
