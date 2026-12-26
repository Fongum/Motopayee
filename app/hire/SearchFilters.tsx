'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import { useCallback } from 'react';
import SaveSearchButton from '../(components)/SaveSearchButton';

/** `total` is null when the query failed: the count is then unknown, not zero. */
export default function HireSearchFilters({ total }: { total: number | null }) {
  const t = useTranslations('HireForm');
  const router = useRouter();
  const searchParams = useSearchParams();

  const update = useCallback((key: string, value: string) => {
    const sp = new URLSearchParams(searchParams.toString());
    if (value) sp.set(key, value);
    else sp.delete(key);
    sp.delete('page');
    router.push(`/hire?${sp.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4 lg:grid-cols-8">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('city')}</label>
          <input
            type="text"
            placeholder={t('egDouala')}
            defaultValue={searchParams.get('city') ?? ''}
            onBlur={(e) => update('city', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && update('city', (e.target as HTMLInputElement).value)}
            className="field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('make')}</label>
          <input
            type="text"
            placeholder={t('egToyota')}
            defaultValue={searchParams.get('make') ?? ''}
            onBlur={(e) => update('make', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && update('make', (e.target as HTMLInputElement).value)}
            className="field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('zone')}</label>
          <select
            defaultValue={searchParams.get('zone') ?? ''}
            onChange={(e) => update('zone', e.target.value)}
            className="field"
          >
            <option value="">{t('all')}</option>
            <option value="A">{t('zoneA')}</option>
            <option value="B">{t('zoneB')}</option>
            <option value="C">{t('zoneC')}</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('type')}</label>
          <select
            defaultValue={searchParams.get('hire_type') ?? ''}
            onChange={(e) => update('hire_type', e.target.value)}
            className="field"
          >
            <option value="">{t('all2')}</option>
            <option value="self_drive">{t('selfdrive')}</option>
            <option value="with_driver">{t('withDriver')}</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('maxPriceday')}</label>
          <input
            type="number"
            placeholder="XAF"
            defaultValue={searchParams.get('max_price') ?? ''}
            onBlur={(e) => update('max_price', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && update('max_price', (e.target as HTMLInputElement).value)}
            className="field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('fuel')}</label>
          <select
            defaultValue={searchParams.get('fuel_type') ?? ''}
            onChange={(e) => update('fuel_type', e.target.value)}
            className="field"
          >
            <option value="">{t('all2')}</option>
            <option value="petrol">{t('petrol')}</option>
            <option value="diesel">{t('diesel')}</option>
            <option value="electric">{t('electric')}</option>
            <option value="hybrid">{t('hybrid')}</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('minSeats')}</label>
          <select
            defaultValue={searchParams.get('min_seats') ?? ''}
            onChange={(e) => update('min_seats', e.target.value)}
            className="field"
          >
            <option value="">{t('all')}</option>
            <option value="4">4+</option>
            <option value="5">5+</option>
            <option value="7">7+</option>
            <option value="9">9+</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{t('sort')}</label>
          <select
            defaultValue={searchParams.get('sort') ?? ''}
            onChange={(e) => update('sort', e.target.value)}
            className="field"
          >
            <option value="">{t('newest')}</option>
            <option value="price_asc">{t('priceLowToHigh')}</option>
            <option value="price_desc">{t('priceHighToLow')}</option>
          </select>
        </div>

      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3">
        {/* The grid shows vehicles already hired out, badged "En location", so a
            renter needs a way to hide what they cannot book today. */}
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            defaultChecked={searchParams.get('available') === 'true'}
            onChange={(e) => update('available', e.target.checked ? 'true' : '')}
            className="w-4 h-4 rounded border-slate-300 text-brand-green focus:ring-brand-green"
          />
          <span className="text-sm text-slate-700 font-medium">{t('availableOnly')}</span>
        </label>

        <SaveSearchButton searchType="hire" />
        {total !== null && (
          <div className="ml-auto text-sm text-slate-500 font-medium tabular">
            {t('vehicleCount', { total })}
          </div>
        )}
      </div>
    </div>
  );
}
