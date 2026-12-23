'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useUser } from '@/lib/auth/client';

export default function OnboardingForm() {
  const t = useTranslations('OnboardingForm');
  const apiError = useApiError();
  const CITIES: Record<string, string[]> = {
    A: ['Douala', 'Yaoundé', 'Limbé', 'Kribi'],
    B: ['Bafoussam', 'Bamenda', 'Ngaoundéré', 'Maroua', 'Bertoua', 'Ebolowa'],
    C: ['Kumba', 'Loum', 'Mbouda', 'Foumban', 'Dschang', t('other')],
  };
  const router = useRouter();
  const { user, loading } = useUser();
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState<'A' | 'B' | 'C'>('A');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && !user) {
    router.push('/login');
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const res = await fetch('/api/auth/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, zone, city }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(apiError(data.error, t('theUpdateFailed')));
      setSubmitting(false);
      return;
    }

    // Redirect to portal
    if (user?.role === 'buyer') router.push('/me/applications');
    else if (user?.role === 'seller_individual' || user?.role === 'seller_dealer') router.push('/me/listings');
    else router.push('/');
    router.refresh();
  }

  const cities = CITIES[zone] ?? [];

  return (
    <div className="w-full max-w-md">
      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-2">{t('completeYourProfile')}</h1>
        <p className="text-slate-500 text-sm mb-8">
          {t('aFewMoreDetailsSo')}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('phone')}</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition"
              placeholder="+237 6XX XXX XXX"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('area')}</label>
            <select
              value={zone}
              onChange={(e) => {
                setZone(e.target.value as 'A' | 'B' | 'C');
                setCity('');
              }}
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition"
            >
              <option value="A">{t('zoneADoualaYaounde')}</option>
              <option value="B">{t('zoneBSecondaryTowns')}</option>
              <option value="C">{t('zoneCRuralOther')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('city')}</label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition"
            >
              <option value="">{t('chooseACity')}</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-green text-white font-semibold py-3 rounded-lg hover:bg-brand-green-dark disabled:opacity-50 transition shadow-sm"
          >
            {submitting ? t('saving') : t('continue')}
          </button>

          <button
            type="button"
            onClick={() => router.push('/')}
            className="w-full text-sm text-slate-400 hover:text-slate-600 py-2"
          >
            {t('skipThisStep')}
          </button>
        </form>
      </div>
    </div>
  );
}
