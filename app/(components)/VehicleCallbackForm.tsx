'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import LegalNote from './LegalNote';
import { trackContact } from '@/lib/track-contact';

/**
 * Callback request on a vehicle page. Most buyers tap WhatsApp and never send
 * the message, which leaves nothing to follow up on — this captures a name and
 * a number so staff can call back, and records the same contact intent as the
 * WhatsApp and call buttons.
 */
export default function VehicleCallbackForm({
  vehicleLabel,
  listingId,
  hireListingId,
  defaultName = '',
}: {
  vehicleLabel: string;
  listingId?: string;
  hireListingId?: string;
  defaultName?: string;
}) {
  const t = useTranslations('Shared');
  const apiError = useApiError();
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');

  const isRental = !!hireListingId;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState('submitting');
    setError('');

    const data = new FormData(form);
    const phone = String(data.get('phone') ?? '').trim();
    const name = String(data.get('name') ?? '').trim();

    if (name.length < 2 || phone.length < 6) {
      setError(t('enterYourNameAndA'));
      setState('error');
      return;
    }

    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_type: isRental ? 'renter' : 'buyer',
          source: 'website',
          name,
          phone,
          interest: vehicleLabel,
          notes: String(data.get('message') ?? '').trim() || undefined,
          listing_id: listingId,
          hire_listing_id: hireListingId,
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        setError(apiError(body?.error, t('couldNotSendPleaseTry')));
        setState('error');
        return;
      }

      trackContact({
        surface: isRental ? 'hire' : 'listing',
        channel: 'form',
        listingId,
        hireListingId,
      });
      form.reset();
      setState('success');
    } catch {
      setError(t('networkErrorPleaseTryAgain'));
      setState('error');
    }
  }

  if (state === 'success') {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
        <p className="font-semibold">{t('requestSent')}</p>
        <p className="mt-1 text-green-700">
          {isRental
            ? t('motopayeeWillCallYouBack')
            : t('motopayeeWillCallYouBack2')}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div>
        <p className="text-sm font-semibold text-slate-800">{t('getACallBack')}</p>
        <p className="text-[11px] text-slate-500 mt-0.5">
          {t('leaveYourNumberAndMotopayee')}
        </p>
      </div>

      <input
        name="name"
        defaultValue={defaultName}
        placeholder={t('yourName')}
        autoComplete="name"
        required
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/10 focus:border-brand-navy"
      />
      <input
        name="phone"
        type="tel"
        placeholder={t('phoneWhatsapp')}
        autoComplete="tel"
        required
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/10 focus:border-brand-navy"
      />
      <textarea
        name="message"
        rows={2}
        placeholder={t('messageOptional')}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/10 focus:border-brand-navy"
      />

      {state === 'error' && <p className="text-xs text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={state === 'submitting'}
        className="w-full rounded-lg bg-brand-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-navy-dark disabled:opacity-60"
      >
        {state === 'submitting' ? t('sending2') : t('requestACallBack')}
      </button>
      <LegalNote />
    </form>
  );
}
