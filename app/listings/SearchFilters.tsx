'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import SaveSearchButton from '../(components)/SaveSearchButton';

const MAKES = ['Toyota', 'Honda', 'Nissan', 'Hyundai', 'Mercedes', 'BMW', 'Peugeot', 'Renault', 'Mitsubishi', 'Kia', 'Volkswagen', 'Ford', 'Suzuki', 'Mazda'];
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1994 }, (_, i) => CURRENT_YEAR - i);

/** `total` is null when the query failed: the count is then unknown, not zero. */
export default function SearchFilters({ total }: { total: number | null }) {
  const t = useTranslations('ListingsForm');
  const FUEL_TYPES = [
    { value: 'petrol',   label: t('petrol') },
    { value: 'diesel',   label: t('diesel') },
    { value: 'hybrid',   label: t('hybrid') },
    { value: 'electric', label: t('electric') },
  ];
  const SORTS = [
    { value: 'newest',     label: t('newest') },
    { value: 'price_asc',  label: t('priceLowToHigh') },
    { value: 'price_desc', label: t('priceHighToLow') },
    { value: 'mileage',    label: t('lowestMileage') },
  ];
  const router = useRouter();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);

  // Count active advanced filters
  const advancedKeys = ['min_year', 'max_year', 'max_mileage', 'fuel_type', 'condition_grade', 'financeable', 'sort'];
  const activeAdvanced = advancedKeys.filter((k) => sp.get(k)).length;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams();
    fd.forEach((val, key) => {
      if (val && String(val).trim()) params.set(key, String(val));
    });
    params.delete('page');
    router.push(`/listings?${params.toString()}`);
  }

  function clearAll() {
    router.push('/listings');
  }

  const hasAnyFilter = Array.from(sp.keys()).some((k) => k !== 'page');

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <form onSubmit={handleSubmit}>
        {/* ── Primary filters ── */}
        <div className="p-4 flex flex-wrap gap-3 items-end">
          {/* Make */}
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('make')}</label>
            <select
              name="make"
              defaultValue={sp.get('make') ?? ''}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            >
              <option value="">{t('allMakes')}</option>
              {MAKES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>

          {/* Zone */}
          <div className="flex-1 min-w-[130px]">
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('zone')}</label>
            <select
              name="zone"
              defaultValue={sp.get('zone') ?? ''}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            >
              <option value="">{t('allZones')}</option>
              <option value="A">{t('zoneAMajorCities')}</option>
              <option value="B">{t('zoneBSecondaryTowns')}</option>
              <option value="C">{t('zoneCRural')}</option>
            </select>
          </div>

          {/* Price range */}
          <div className="flex-1 min-w-[120px]">
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('minPriceXaf')}</label>
            <input
              type="number"
              name="min_price"
              defaultValue={sp.get('min_price') ?? ''}
              placeholder="0"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            />
          </div>
          <div className="flex-1 min-w-[120px]">
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('maxPriceXaf')}</label>
            <input
              type="number"
              name="max_price"
              defaultValue={sp.get('max_price') ?? ''}
              placeholder={t('noLimit')}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            />
          </div>

          {/* Sort */}
          <div className="flex-1 min-w-[150px]">
            <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('sortBy')}</label>
            <select
              name="sort"
              defaultValue={sp.get('sort') ?? 'newest'}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
            >
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="bg-brand-green text-white font-bold px-6 py-2.5 rounded-lg hover:bg-brand-green-dark transition flex items-center gap-2 whitespace-nowrap"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {t('search')}
          </button>
        </div>

        {/* ── Advanced toggle ── */}
        <div className="border-t border-slate-100 px-4 py-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex items-center gap-2 text-sm font-semibold text-brand-navy hover:text-brand-green transition"
          >
            <svg className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            {t('moreFilters')}
            {activeAdvanced > 0 && (
              <span className="bg-brand-green text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {activeAdvanced}
              </span>
            )}
          </button>
          <div className="flex items-center gap-4">
            <SaveSearchButton searchType="listing" />
            {total !== null && (
              <p className="text-sm text-slate-500">
                {t.rich('vehicleCount', { total, b: (chunks) => <span className="font-bold text-brand-navy">{chunks}</span> })}
              </p>
            )}
            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs text-slate-400 hover:text-red-500 transition flex items-center gap-1"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                {t('clearAll')}
              </button>
            )}
          </div>
        </div>

        {/* ── Advanced filters (collapsible) ── */}
        {open && (
          <div className="border-t border-slate-100 p-4 bg-slate-50 flex flex-wrap gap-3">
            {/* Year range */}
            <div className="flex-1 min-w-[110px]">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('fromYear')}</label>
              <select
                name="min_year"
                defaultValue={sp.get('min_year') ?? ''}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
              >
                <option value="">{t('any')}</option>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div className="flex-1 min-w-[110px]">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('toYear')}</label>
              <select
                name="max_year"
                defaultValue={sp.get('max_year') ?? ''}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
              >
                <option value="">{t('any')}</option>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            {/* Max mileage */}
            <div className="flex-1 min-w-[130px]">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('maxKm')}</label>
              <select
                name="max_mileage"
                defaultValue={sp.get('max_mileage') ?? ''}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
              >
                <option value="">{t('noLimit')}</option>
                <option value="30000">{t('under30000Km')}</option>
                <option value="60000">{t('under60000Km')}</option>
                <option value="100000">{t('under100000Km')}</option>
                <option value="150000">{t('under150000Km')}</option>
                <option value="200000">{t('under200000Km')}</option>
              </select>
            </div>

            {/* Fuel type */}
            <div className="flex-1 min-w-[130px]">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('fuel')}</label>
              <select
                name="fuel_type"
                defaultValue={sp.get('fuel_type') ?? ''}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
              >
                <option value="">{t('all')}</option>
                {FUEL_TYPES.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>

            {/* Condition grade */}
            <div className="flex-1 min-w-[130px]">
              <label className="block text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">{t('condition')}</label>
              <select
                name="condition_grade"
                defaultValue={sp.get('condition_grade') ?? ''}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-navy focus:ring-2 focus:ring-brand-navy/10"
              >
                <option value="">{t('all')}</option>
                <option value="A">{t('aExcellent')}</option>
                <option value="B">{t('bGood')}</option>
                <option value="C">{t('cFair')}</option>
                <option value="D">{t('dPoor')}</option>
              </select>
            </div>

            {/* Financeable */}
            <div className="flex-1 min-w-[150px] flex items-end">
              <label className="flex items-center gap-3 cursor-pointer select-none py-2.5 px-3 bg-white border border-slate-300 rounded-lg w-full hover:border-brand-green transition">
                <input
                  type="checkbox"
                  name="financeable"
                  value="true"
                  defaultChecked={sp.get('financeable') === 'true'}
                  className="w-4 h-4 rounded text-brand-green focus:ring-brand-green"
                />
                <span className="text-sm font-medium text-slate-700">{t('financingAvailableOnly')}</span>
              </label>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
