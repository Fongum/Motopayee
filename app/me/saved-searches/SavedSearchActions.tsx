'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';

interface Props {
  searchId: string;
  active: boolean;
}

export default function SavedSearchActions({ searchId, active }: Props) {
  const t = useTranslations('AccountForm');
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggleActive() {
    setLoading(true);
    await fetch(`/api/saved-searches/${searchId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    });
    setLoading(false);
    router.refresh();
  }

  async function remove() {
    if (!confirm(t('deleteThisSearch'))) return;
    setLoading(true);
    await fetch(`/api/saved-searches/${searchId}`, { method: 'DELETE' });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex gap-3 mt-2">
      <button
        onClick={toggleActive}
        disabled={loading}
        className={`text-xs font-medium ${active ? 'text-amber-600' : 'text-green-600'} hover:underline disabled:opacity-50`}
      >
        {active ? t('turnOff') : t('turnOn')}
      </button>
      <button
        onClick={remove}
        disabled={loading}
        className="text-xs text-red-500 hover:underline disabled:opacity-50"
      >
        {t('delete')}
      </button>
    </div>
  );
}
