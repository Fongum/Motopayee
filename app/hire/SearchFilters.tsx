'use client';

import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import { useCallback } from 'react';
import SaveSearchButton from '../(components)/SaveSearchButton';

export default function HireSearchFilters({ total }: { total: number }) {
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
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Ville</label>
          <input
            type="text"
            placeholder="Ex: Douala"
            defaultValue={searchParams.get('city') ?? ''}
            onBlur={(e) => update('city', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && update('city', (e.target as HTMLInputElement).value)}
            className="field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Marque</label>
          <input
            type="text"
            placeholder="Ex: Toyota"
            defaultValue={searchParams.get('make') ?? ''}
            onBlur={(e) => update('make', e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && update('make', (e.target as HTMLInputElement).value)}
            className="field"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Zone</label>
          <select
            defaultValue={searchParams.get('zone') ?? ''}
            onChange={(e) => update('zone', e.target.value)}
            className="field"
          >
            <option value="">Toutes</option>
            <option value="A">Zone A</option>
            <option value="B">Zone B</option>
            <option value="C">Zone C</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Type</label>
          <select
            defaultValue={searchParams.get('hire_type') ?? ''}
            onChange={(e) => update('hire_type', e.target.value)}
            className="field"
          >
            <option value="">Tous</option>
            <option value="self_drive">Sans chauffeur</option>
            <option value="with_driver">Avec chauffeur</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Prix max/jour</label>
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
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Carburant</label>
          <select
            defaultValue={searchParams.get('fuel_type') ?? ''}
            onChange={(e) => update('fuel_type', e.target.value)}
            className="field"
          >
            <option value="">Tous</option>
            <option value="petrol">Essence</option>
            <option value="diesel">Diesel</option>
            <option value="electric">Électrique</option>
            <option value="hybrid">Hybride</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Places min.</label>
          <select
            defaultValue={searchParams.get('min_seats') ?? ''}
            onChange={(e) => update('min_seats', e.target.value)}
            className="field"
          >
            <option value="">Toutes</option>
            <option value="4">4+</option>
            <option value="5">5+</option>
            <option value="7">7+</option>
            <option value="9">9+</option>
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Tri</label>
          <select
            defaultValue={searchParams.get('sort') ?? ''}
            onChange={(e) => update('sort', e.target.value)}
            className="field"
          >
            <option value="">Plus récent</option>
            <option value="price_asc">Prix croissant</option>
            <option value="price_desc">Prix décroissant</option>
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
          <span className="text-sm text-slate-700 font-medium">Disponible uniquement</span>
        </label>

        <SaveSearchButton searchType="hire" />
        <div className="ml-auto text-sm text-slate-500 font-medium tabular">
          {total} véhicule{total !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}
