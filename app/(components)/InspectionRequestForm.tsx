'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import LegalNote from './LegalNote';

interface InspectionRequestFormProps {
  listingId: string;
  vehicleLabel: string;
  defaultName?: string;
}

type SubmitState = 'idle' | 'submitting' | 'success' | 'error';

export default function InspectionRequestForm({
  listingId,
  vehicleLabel,
  defaultName = '',
}: InspectionRequestFormProps) {
  const t = useTranslations('Shared');
  const apiError = useApiError();
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredWindow, setPreferredWindow] = useState('');
  const [notes, setNotes] = useState('');
  const [state, setState] = useState<SubmitState>('idle');
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState('submitting');
    setError('');

    const response = await fetch('/api/inspection-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        listing_id: listingId,
        requester_name: name,
        requester_phone: phone,
        requester_email: email,
        preferred_window: preferredWindow,
        notes,
      }),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      setError(apiError(payload?.error, t('weCouldNotSubmitYour')));
      setState('error');
      return;
    }

    setState('success');
    setPhone('');
    setEmail('');
    setPreferredWindow('');
    setNotes('');
  };

  if (state === 'success') {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <p className="text-sm font-semibold text-green-900">{t('inspectionRequestReceived')}</p>
        <p className="mt-1 text-xs leading-relaxed text-green-700">
          {t('motopayeeWillContactYouTo')}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3">
        <p className="text-sm font-semibold text-slate-900">{t('requestAMotopayeeInspection')}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {t('aTeamMemberWillCall', { vehicleLabel })}
        </p>
      </div>

      <div className="space-y-3">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          minLength={2}
          maxLength={120}
          placeholder={t('yourName')}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
        />
        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          required
          minLength={6}
          maxLength={40}
          placeholder={t('phoneWhatsapp')}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
        />
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          maxLength={160}
          placeholder={t('emailOptional')}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
        />
        <input
          value={preferredWindow}
          onChange={(event) => setPreferredWindow(event.target.value)}
          maxLength={160}
          placeholder={t('preferredTimeOptional')}
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
        />
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={1000}
          placeholder={t('questionOrUsefulDetailOptional')}
          rows={3}
          className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
        />
      </div>

      {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={state === 'submitting'}
        className="mt-4 w-full rounded-lg bg-brand-navy py-3 text-sm font-semibold text-white transition hover:bg-brand-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {state === 'submitting' ? t('sending') : t('requestInspection')}
      </button>
      <LegalNote className="mt-3" />
    </form>
  );
}
