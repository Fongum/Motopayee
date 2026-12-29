'use client';

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useApiError } from '@/i18n/useApiError';
import { formatXAF } from '@/lib/format';
import {
  REQUEST_TIMINGS,
  VEHICLE_REQUEST_BUDGETS,
  VEHICLE_REQUEST_CAMPAIGN,
  VEHICLE_TEXT_MAX,
  describeVehicleRequest,
  isCallablePhone,
} from '@/lib/vehicle-request';

type Field = 'vehicle' | 'name' | 'phone';
const FIELDS: Field[] = ['vehicle', 'name', 'phone'];

// 16px on phones: iOS zooms the page when a smaller field takes focus.
const inputCls = 'field text-base sm:text-sm aria-[invalid=true]:border-red-500';

export default function VehicleRequestForm({
  vehicle = '',
  budget,
  financing = false,
}: {
  vehicle?: string;
  budget?: number;
  financing?: boolean;
}) {
  const t = useTranslations('VehicleRequest');
  const locale = useLocale();
  const apiError = useApiError();
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const done = useRef<HTMLHeadingElement>(null);

  // The form is replaced by the confirmation, so focus has to follow it.
  useEffect(() => {
    if (sentTo) done.current?.focus();
  }, [sentTo]);

  const budgets = budget && !VEHICLE_REQUEST_BUDGETS.includes(budget)
    ? [...VEHICLE_REQUEST_BUDGETS, budget].sort((a, b) => a - b)
    : VEHICLE_REQUEST_BUDGETS;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? '').trim();

    const found: Partial<Record<Field, string>> = {};
    if (text('vehicle').length < 2) found.vehicle = t('vehicleMissing');
    if (text('name').length < 2) found.name = t('nameMissing');
    if (!isCallablePhone(text('phone'))) found.phone = t('phoneMissing');
    setErrors(found);
    setFailure('');
    const first = FIELDS.find((field) => found[field]);
    if (first) {
      (form.elements.namedItem(first) as HTMLElement | null)?.focus();
      return;
    }

    setSending(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_type: 'buyer',
          source: 'website',
          campaign_name: VEHICLE_REQUEST_CAMPAIGN,
          name: text('name'),
          phone: text('phone'),
          city: text('city') || undefined,
          interest: describeVehicleRequest({
            vehicle: text('vehicle'),
            budget: Number(text('budget')) || undefined,
            financing: data.get('financing') === 'on',
            locale,
          }),
          request: {
            details: text('vehicle').replace(/\s+/g, ' '),
            budget_max_xaf: Number(text('budget')) || undefined,
            timing: text('timing') || undefined,
            financing: data.get('financing') === 'on',
            locale,
          },
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setFailure(apiError(body?.error, t('notSent')));
        return;
      }
      setSentTo(text('phone'));
    } catch {
      setFailure(t('offline'));
    } finally {
      setSending(false);
    }
  }

  if (sentTo) {
    return (
      <div className="rounded-2xl bg-white p-6 text-left sm:p-8">
        <h3 ref={done} tabIndex={-1} className="text-xl font-semibold text-brand-navy focus-visible:outline-none">{t('sentTitle')}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-700">{t('sentText', { phone: sentTo })}</p>
        <button type="button" onClick={() => setSentTo('')} className="btn-secondary mt-6">{t('sendAnother')}</button>
      </div>
    );
  }

  const field = (name: Field) => ({
    id: `request-${name}`,
    name,
    className: inputCls,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `request-${name}-error` : undefined,
  });
  const problem = (name: Field) =>
    errors[name] && <p id={`request-${name}-error`} className="mt-1.5 text-sm text-red-700">{errors[name]}</p>;

  return (
    <form onSubmit={submit} noValidate className="grid gap-x-4 gap-y-5 rounded-2xl bg-white p-5 text-left sm:grid-cols-2 sm:p-8">
      <div className="sm:col-span-2">
        <label htmlFor="request-vehicle" className="field-label text-sm">{t('vehicle')}</label>
        <textarea {...field('vehicle')} rows={2} maxLength={VEHICLE_TEXT_MAX} defaultValue={vehicle} placeholder={t('vehicleExample')} />
        {problem('vehicle')}
      </div>
      <div>
        <label htmlFor="request-budget" className="field-label text-sm">{t('budget')}</label>
        <select id="request-budget" name="budget" defaultValue={budget ?? ''} className={inputCls}>
          <option value="">{t('budgetUnknown')}</option>
          {budgets.map((amount) => (
            <option key={amount} value={amount}>{t('budgetUpTo', { amount: formatXAF(amount, locale) })}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="request-timing" className="field-label text-sm">{t('timing')}</label>
        <select id="request-timing" name="timing" defaultValue="" className={inputCls}>
          <option value="">{t('timingUnknown')}</option>
          {REQUEST_TIMINGS.map((when) => <option key={when} value={when}>{t(`timings.${when}`)}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="request-city" className="field-label text-sm">{t('city')}</label>
        <input id="request-city" name="city" maxLength={80} autoComplete="address-level2" className={inputCls} />
      </div>
      <div>
        <label htmlFor="request-name" className="field-label text-sm">{t('name')}</label>
        <input {...field('name')} maxLength={120} autoComplete="name" />
        {problem('name')}
      </div>
      <div>
        <label htmlFor="request-phone" className="field-label text-sm">{t('phone')}</label>
        <input {...field('phone')} type="tel" inputMode="tel" maxLength={40} autoComplete="tel" />
        {problem('phone')}
      </div>
      <label className="flex items-start gap-3 text-sm text-slate-700 sm:col-span-2">
        <input type="checkbox" name="financing" defaultChecked={financing} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-green" />
        <span>
          {t('financing')}
          <span className="block text-slate-500">{t('financingNote')}</span>
        </span>
      </label>
      {failure && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 sm:col-span-2">{failure}</p>}
      <div className="sm:col-span-2">
        <button type="submit" disabled={sending} className="btn-primary w-full py-3.5 text-base sm:w-auto sm:px-8">
          {sending ? t('sending') : t('send')}
        </button>
        <p className="mt-3 text-sm text-slate-500">{t('phoneUse')}</p>
      </div>
    </form>
  );
}
