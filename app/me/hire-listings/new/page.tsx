'use client';

import { HIRE_FEATURES, featureLabel } from '@/lib/hire-features';
import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState, use } from 'react';
import { useRouter } from '@/i18n/navigation';

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(searchParams: SearchParams | undefined, key: string) {
  const value = searchParams?.[key];
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export default function NewHireListingPage(props: { searchParams: Promise<SearchParams> }) {
  const t = useTranslations('AccountForm');
  const status = useTranslations('Status');
  const apiError = useApiError();
  const searchParams = use(props.searchParams);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const launchLeadId = firstParam(searchParams, 'launch_lead_id');

  function toggleFeature(f: string) {
    setSelectedFeatures((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const form = new FormData(e.currentTarget);

    const body: Record<string, unknown> = {
      make: form.get('make'),
      model: form.get('model'),
      year: parseInt(form.get('year') as string),
      fuel_type: form.get('fuel_type'),
      transmission: form.get('transmission'),
      color: form.get('color') || undefined,
      seats: parseInt(form.get('seats') as string) || 5,
      engine_cc: form.get('engine_cc') ? parseInt(form.get('engine_cc') as string) : undefined,
      plate_number: form.get('plate_number') || undefined,
      hire_type: form.get('hire_type'),
      daily_rate: parseInt(form.get('daily_rate') as string),
      weekly_rate: form.get('weekly_rate') ? parseInt(form.get('weekly_rate') as string) : undefined,
      monthly_rate: form.get('monthly_rate') ? parseInt(form.get('monthly_rate') as string) : undefined,
      deposit_amount: form.get('deposit_amount') ? parseInt(form.get('deposit_amount') as string) : 0,
      driver_daily_rate: form.get('driver_daily_rate') ? parseInt(form.get('driver_daily_rate') as string) : undefined,
      mileage_limit_per_day_km: form.get('mileage_limit') ? parseInt(form.get('mileage_limit') as string) : undefined,
      extra_km_charge: form.get('extra_km_charge') ? parseInt(form.get('extra_km_charge') as string) : undefined,
      min_hire_days: parseInt(form.get('min_hire_days') as string) || 1,
      max_hire_days: form.get('max_hire_days') ? parseInt(form.get('max_hire_days') as string) : undefined,
      city: form.get('city'),
      zone: form.get('zone'),
      address: form.get('address') || undefined,
      description: form.get('description') || undefined,
      conditions: form.get('conditions') || undefined,
      features: selectedFeatures,
      insurance_included: form.get('insurance_included') === 'on',
      launch_lead_id: launchLeadId || undefined,
    };

    try {
      const res = await fetch('/api/hire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(apiError(data.error, t('weCouldNotCreateIt2')));
        return;
      }
      router.push(`/me/hire-listings/${data.id}/photos`);
    } catch {
      setError(t('networkError'));
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#3d9e3d]';
  const labelCls = 'block text-xs font-semibold text-gray-600 mb-1';

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-6">{t('addAVehicleForRent')}</h1>

      {launchLeadId && (
        <div className="mb-6 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3 text-sm text-teal-900">
          {t('weFilledInTheCity')}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Vehicle Info */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-sm font-bold text-gray-800 mb-4">{t('vehicleInformation')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>{t('make')}</label>
              <input name="make" required placeholder={t('egToyota')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('model')}</label>
              <input name="model" required placeholder={t('egCorolla')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('year')}</label>
              <input name="year" type="number" required min={1990} max={2027} placeholder="2020" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('fuel')}</label>
              <select name="fuel_type" className={inputCls}>
                <option value="petrol">{t('petrol')}</option>
                <option value="diesel">{t('diesel')}</option>
                <option value="electric">{t('electric')}</option>
                <option value="hybrid">{t('hybrid')}</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>{t('gearbox')}</label>
              <select name="transmission" className={inputCls}>
                <option value="automatic">{t('automatic')}</option>
                <option value="manual">{t('manual')}</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>{t('seats')}</label>
              <input name="seats" type="number" min={2} max={50} defaultValue={5} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('colour')}</label>
              <input name="color" placeholder={t('egBlack')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('engineSizeCc')}</label>
              <input name="engine_cc" type="number" placeholder="1800" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('numberPlate')}</label>
              <input name="plate_number" placeholder={t('egLt1234aa')} className={inputCls} />
            </div>
          </div>
        </section>

        {/* Hire Config */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-sm font-bold text-gray-800 mb-4">{t('rentalSetup')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>{t('rentalType')}</label>
              <select name="hire_type" className={inputCls}>
                <option value="self_drive">{t('selfdrive')}</option>
                <option value="with_driver">{t('withDriver')}</option>
                <option value="both">{t('bothOptions')}</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>{t('dailyRateXaf')}</label>
              <input name="daily_rate" type="number" required min={1000} placeholder="25000" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('weeklyRateXaf')}</label>
              <input name="weekly_rate" type="number" placeholder="150000" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('monthlyRateXaf')}</label>
              <input name="monthly_rate" type="number" placeholder="500000" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('depositXaf')}</label>
              <input name="deposit_amount" type="number" defaultValue={0} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('driverPerDayXaf')}</label>
              <input name="driver_daily_rate" type="number" placeholder="10000" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('kmLimitPerDay')}</label>
              <input name="mileage_limit" type="number" placeholder="200" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('costPerExtraKmXaf')}</label>
              <input name="extra_km_charge" type="number" placeholder="100" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('minimumLengthDays')}</label>
              <input name="min_hire_days" type="number" min={1} defaultValue={1} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('maximumLengthDays')}</label>
              <input name="max_hire_days" type="number" placeholder="30" className={inputCls} />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <input name="insurance_included" type="checkbox" id="insurance" className="w-4 h-4 text-[#3d9e3d] rounded" />
              <label htmlFor="insurance" className="text-sm text-gray-700">{t('insuranceIncluded')}</label>
            </div>
          </div>
        </section>

        {/* Location */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-sm font-bold text-gray-800 mb-4">{t('location')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>{t('city')}</label>
              <input name="city" required defaultValue={firstParam(searchParams, 'city')} placeholder={t('egDouala')} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{t('zone2')}</label>
              <select name="zone" className={inputCls}>
                <option value="A">{t('zoneA')}</option>
                <option value="B">{t('zoneB')}</option>
                <option value="C">{t('zoneC')}</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>{t('address')}</label>
              <input name="address" placeholder={t('areaStreet')} className={inputCls} />
            </div>
          </div>
        </section>

        {/* Description & Conditions */}
        <section className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-sm font-bold text-gray-800 mb-4">{t('descriptionAndTerms')}</h2>
          <div className="space-y-4">
            <div>
              <label className={labelCls}>{t('description')}</label>
              <textarea name="description" rows={3} defaultValue={firstParam(searchParams, 'description')} placeholder={t('describeYourVehicle')} className={inputCls + ' resize-none'} />
            </div>
            <div>
              <label className={labelCls}>{t('rentalTerms')}</label>
              <textarea name="conditions" rows={3} defaultValue={firstParam(searchParams, 'conditions')} placeholder={t('requirementsFuelPolicy')} className={inputCls + ' resize-none'} />
            </div>
            <div>
              <label className={labelCls}>{t('features')}</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {HIRE_FEATURES.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => toggleFeature(f)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition ${
                      selectedFeatures.includes(f)
                        ? 'bg-[#3d9e3d] text-white border-[#3d9e3d]'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-[#3d9e3d]'
                    }`}
                  >
                    {featureLabel(status, f)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-4 py-3">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#3d9e3d] text-white font-semibold py-3 rounded-xl hover:bg-[#2d8a2d] transition disabled:opacity-50"
        >
          {loading ? t('creating2') : t('continueToPhotos')}
        </button>
      </form>
    </div>
  );
}
