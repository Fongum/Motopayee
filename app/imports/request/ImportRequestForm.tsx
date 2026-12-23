'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import type { ImportBodyType, FuelType, TransmissionType } from '@/lib/types';

type FormState = {
  offerId: string;
  make: string;
  model: string;
  yearMin: string;
  yearMax: string;
  budgetMaxXaf: string;
  bodyType: '' | ImportBodyType;
  fuelType: '' | FuelType;
  transmission: '' | TransmissionType;
  colorPreferences: string;
  notes: string;
};

type InitialValues = Partial<FormState>;

type Props = {
  initialValues?: InitialValues;
};

const INITIAL_STATE: FormState = {
  offerId: '',
  make: '',
  model: '',
  yearMin: '',
  yearMax: '',
  budgetMaxXaf: '',
  bodyType: '',
  fuelType: '',
  transmission: '',
  colorPreferences: '',
  notes: '',
};

export default function ImportRequestForm({ initialValues }: Props) {
  const t = useTranslations('ImportsForm');
  const apiError = useApiError();
  const BODY_TYPES: Array<{ value: '' | ImportBodyType; label: string }> = [
    { value: '', label: t('anyBodyType') },
    { value: 'sedan', label: t('saloon') },
    { value: 'suv', label: 'SUV' },
    { value: 'pickup', label: t('pickup') },
    { value: 'hatchback', label: t('hatchback') },
    { value: 'van', label: t('van') },
    { value: 'coupe', label: t('coupe') },
    { value: 'wagon', label: t('estate') },
    { value: 'other', label: t('other') },
  ];
  const FUEL_TYPES: Array<{ value: '' | FuelType; label: string }> = [
    { value: '', label: t('anyFuel') },
    { value: 'petrol', label: t('petrol') },
    { value: 'diesel', label: t('diesel') },
    { value: 'hybrid', label: t('hybrid') },
    { value: 'electric', label: t('electric') },
    { value: 'other', label: t('other') },
  ];
  const TRANSMISSIONS: Array<{ value: '' | TransmissionType; label: string }> = [
    { value: '', label: t('anyGearbox') },
    { value: 'automatic', label: t('automatic') },
    { value: 'manual', label: t('manual') },
    { value: 'other', label: t('other') },
  ];
  const router = useRouter();
  const [form, setForm] = useState<FormState>({ ...INITIAL_STATE, ...initialValues });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    const payload = {
      mode: form.offerId ? 'offer' : 'custom',
      source_country: 'US',
      offer_id: form.offerId || null,
      make: form.make.trim(),
      model: form.model.trim() || null,
      year_min: form.yearMin ? Number(form.yearMin) : null,
      year_max: form.yearMax ? Number(form.yearMax) : null,
      budget_max_xaf: Number(form.budgetMaxXaf),
      body_type: form.bodyType || null,
      fuel_type: form.fuelType || null,
      transmission: form.transmission || null,
      color_preferences: form.colorPreferences.trim() || null,
      notes: form.notes.trim() || null,
    };

    const response = await fetch('/api/imports/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      setError(apiError(data?.error, t('weCouldNotSendYour')));
      setSubmitting(false);
      return;
    }

    router.push('/me/import-requests?submitted=1');
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2">
        {form.offerId && (
          <input type="hidden" value={form.offerId} readOnly />
        )}
        <div>
          <label htmlFor="make" className="block text-sm font-medium text-slate-700 mb-2">
            {t('make')}
          </label>
          <input
            id="make"
            value={form.make}
            onChange={(event) => update('make', event.target.value)}
            required
            placeholder="Toyota"
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="model" className="block text-sm font-medium text-slate-700 mb-2">
            {t('model')}
          </label>
          <input
            id="model"
            value={form.model}
            onChange={(event) => update('model', event.target.value)}
            placeholder="RAV4"
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="yearMin" className="block text-sm font-medium text-slate-700 mb-2">
            {t('earliestYear')}
          </label>
          <input
            id="yearMin"
            type="number"
            min="1960"
            max="2030"
            value={form.yearMin}
            onChange={(event) => update('yearMin', event.target.value)}
            placeholder="2016"
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="yearMax" className="block text-sm font-medium text-slate-700 mb-2">
            {t('latestYear')}
          </label>
          <input
            id="yearMax"
            type="number"
            min="1960"
            max="2030"
            value={form.yearMax}
            onChange={(event) => update('yearMax', event.target.value)}
            placeholder="2021"
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="budgetMaxXaf" className="block text-sm font-medium text-slate-700 mb-2">
            {t('maximumBudgetXaf')}
          </label>
          <input
            id="budgetMaxXaf"
            type="number"
            min="500000"
            step="1000"
            value={form.budgetMaxXaf}
            onChange={(event) => update('budgetMaxXaf', event.target.value)}
            required
            placeholder="12000000"
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="bodyType" className="block text-sm font-medium text-slate-700 mb-2">
            {t('bodyType')}
          </label>
          <select
            id="bodyType"
            value={form.bodyType}
            onChange={(event) => update('bodyType', event.target.value as FormState['bodyType'])}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          >
            {BODY_TYPES.map((option) => (
              <option key={option.label} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="fuelType" className="block text-sm font-medium text-slate-700 mb-2">
            {t('fuel')}
          </label>
          <select
            id="fuelType"
            value={form.fuelType}
            onChange={(event) => update('fuelType', event.target.value as FormState['fuelType'])}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          >
            {FUEL_TYPES.map((option) => (
              <option key={option.label} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="transmission" className="block text-sm font-medium text-slate-700 mb-2">
            {t('gearbox')}
          </label>
          <select
            id="transmission"
            value={form.transmission}
            onChange={(event) => update('transmission', event.target.value as FormState['transmission'])}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          >
            {TRANSMISSIONS.map((option) => (
              <option key={option.label} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="colorPreferences" className="block text-sm font-medium text-slate-700 mb-2">
            {t('colourPreferences')}
          </label>
          <input
            id="colorPreferences"
            value={form.colorPreferences}
            onChange={(event) => update('colorPreferences', event.target.value)}
            placeholder={t('whiteBlackSilver')}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-2">
          {t('additionalNotes')}
        </label>
        <textarea
          id="notes"
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          rows={5}
          placeholder={t('preferredMileageTitlePreferenceAuctions')}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-brand-navy focus:outline-none"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-brand-navy">{t('usImportRequest')}</p>
          <p className="text-xs text-slate-600">
            {t('motopayeeWillLookAtYour')}
          </p>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-brand-navy px-5 py-3 text-sm font-semibold text-white hover:bg-brand-navy-dark disabled:opacity-60"
        >
          {submitting ? t('sending') : t('sendRequest')}
        </button>
      </div>
    </form>
  );
}
