'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

interface Props {
  searchType: 'listing' | 'hire';
}

export default function SaveSearchButton({ searchType }: Props) {
  const t = useTranslations('Shared');
  const apiError = useApiError();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [notifyVia, setNotifyVia] = useState('none');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (!label.trim()) {
      setError(t('giveThisSearchAName'));
      return;
    }
    setLoading(true);
    setError('');

    // Build filters from current search params
    const filters: Record<string, string> = {};
    searchParams.forEach((val, key) => {
      if (key !== 'page') filters[key] = val;
    });

    const res = await fetch('/api/saved-searches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ search_type: searchType, label, filters, notify_via: notifyVia }),
    });

    if (res.ok) {
      setSuccess(true);
      setTimeout(() => { setSuccess(false); setOpen(false); setLabel(''); }, 2000);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(apiError(data.error, t('thatDidntWorkAreYou')));
    }
    setLoading(false);
  }

  // Only show if there are active filters
  const hasFilters = Array.from(searchParams.keys()).some((k) => k !== 'page');
  if (!hasFilters) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-navy hover:text-brand-green transition"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
        {t('saveThisSearch')}
      </button>

      {open && (
        <div className="absolute top-full mt-2 right-0 w-72 bg-white rounded-lg border border-slate-200 shadow-card-hover p-4 z-50">
          {success ? (
            <p className="text-sm text-green-600 font-semibold text-center py-2">{t('searchSaved')}</p>
          ) : (
            <>
              <div className="mb-3">
                <label className="block text-xs text-slate-500 mb-1">{t('searchName')}</label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={t('egToyotaDoualaUnder5m')}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
                />
              </div>
              <div className="mb-3">
                <label className="block text-xs text-slate-500 mb-1">{t('notifications')}</label>
                <select
                  value={notifyVia}
                  onChange={(e) => setNotifyVia(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
                >
                  <option value="none">{t('none')}</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="sms">SMS</option>
                </select>
              </div>
              {error && <p className="text-xs text-red-500 mb-2">{error}</p>}
              <button
                onClick={save}
                disabled={loading}
                className="w-full bg-brand-navy text-white font-semibold py-2 rounded-lg text-sm hover:bg-brand-navy-dark transition disabled:opacity-50"
              >
                {loading ? t('saving') : t('save')}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
