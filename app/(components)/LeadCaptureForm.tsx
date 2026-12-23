'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import LegalNote from './LegalNote';

type LeadType = 'seller' | 'dealer' | 'rental_owner' | 'buyer' | 'renter' | 'mfi' | 'inspection' | 'other';

export default function LeadCaptureForm({
  leadType,
  source = 'website',
  defaultInterest,
  campaignName,
  compact = false,
}: {
  leadType: LeadType;
  source?: string;
  defaultInterest?: string;
  campaignName?: string;
  compact?: boolean;
}) {
  const t = useTranslations('Shared');
  const apiError = useApiError();
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('submitting');
    setError('');

    // Kept now: React clears currentTarget once the handler awaits.
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      lead_type: leadType,
      source,
      name: String(form.get('name') ?? ''),
      business_name: String(form.get('business_name') ?? ''),
      phone: String(form.get('phone') ?? ''),
      email: String(form.get('email') ?? ''),
      city: String(form.get('city') ?? ''),
      interest: String(form.get('interest') ?? defaultInterest ?? ''),
      notes: String(form.get('notes') ?? ''),
      campaign_name: campaignName,
    };

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(apiError(data?.error, t('sendingFailed')));
        setState('error');
        return;
      }
      formElement.reset();
      setState('success');
    } catch {
      setError(t('networkError'));
      setState('error');
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 text-left">
      {state === 'success' && (
        <div className="rounded-lg border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
          {t('requestReceivedMotopayeeWillContact')}
        </div>
      )}
      {state === 'error' && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className={`grid gap-4 ${compact ? '' : 'md:grid-cols-2'}`}>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{t('name')}</span>
          <input name="name" required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        {!compact && (
          <label className="block">
            <span className="text-xs font-medium text-slate-600">{t('company')}</span>
            <input name="business_name" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </label>
        )}
      </div>

      <div className={`grid gap-4 ${compact ? '' : 'md:grid-cols-3'}`}>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{t('phone')}</span>
          <input name="phone" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{t('email')}</span>
          <input name="email" type="email" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{t('city')}</span>
          <input name="city" placeholder={t('egYaounde')} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
      </div>

      <label className="block">
        <span className="text-xs font-medium text-slate-600">{t('whatYouNeed')}</span>
        <input
          name="interest"
          defaultValue={defaultInterest}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-slate-600">{t('notes')}</span>
        <textarea name="notes" rows={3} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </label>

      <button
        type="submit"
        disabled={state === 'submitting'}
        className="w-full rounded-lg bg-brand-green px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-green-dark disabled:opacity-60"
      >
        {state === 'submitting' ? t('sending') : t('send')}
      </button>
      <LegalNote />
    </form>
  );
}
