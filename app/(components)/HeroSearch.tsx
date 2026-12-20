'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const TABS = [
  { key: 'buy', label: 'Acheter', action: '/listings' },
  { key: 'hire', label: 'Louer', action: '/hire' },
  { key: 'finance', label: 'Financer', action: '/apply' },
  { key: 'import', label: 'Importer', action: '/imports' },
  { key: 'sell', label: 'Vendre', action: '/sell' },
] as const;

type Tab = typeof TABS[number]['key'];

const fieldCls =
  'w-full appearance-none rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-navy/10';
const labelCls = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500';
const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-brand-green px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-green-dark';
const secondaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-brand-navy transition hover:border-slate-400 hover:bg-slate-50';

function Select({ name, label, children }: { name: string; label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0 flex-1">
      <span className={labelCls}>{label}</span>
      <span className="relative block">
        <select name={name} className={`${fieldCls} pr-9`}>{children}</select>
        <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </span>
    </label>
  );
}

function SearchIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

export default function HeroSearch({ makes }: { makes: string[] }) {
  const [tab, setTab] = useState<Tab>('buy');
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const active = TABS.find((t) => t.key === tab)!;
    const sp = new URLSearchParams();

    if (tab === 'buy') {
      const make = form.get('make') as string;
      const zone = form.get('zone') as string;
      const maxPrice = form.get('max_price') as string;
      if (make) sp.set('make', make);
      if (zone) sp.set('zone', zone);
      if (maxPrice) sp.set('max_price', maxPrice);
    } else if (tab === 'hire') {
      const city = form.get('city') as string;
      const hireType = form.get('hire_type') as string;
      const maxPrice = form.get('max_price') as string;
      if (city) sp.set('city', city);
      if (hireType) sp.set('hire_type', hireType);
      if (maxPrice) sp.set('max_price', maxPrice);
    } else {
      router.push(active.action);
      return;
    }

    const qs = sp.toString();
    router.push(qs ? `${active.action}?${qs}` : active.action);
  }

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-panel ring-1 ring-black/5">
      {/* Tabs */}
      <div role="tablist" aria-label="Que souhaitez-vous faire ?" className="flex overflow-x-auto border-b border-slate-200 px-2 [scrollbar-width:none]">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`relative shrink-0 px-4 py-3.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? 'text-brand-navy after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-green'
                : 'text-slate-500 hover:text-brand-navy'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-5">
        {tab === 'buy' && (
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <Select name="make" label="Marque">
              <option value="">Toutes les marques</option>
              {makes.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
            <Select name="zone" label="Zone">
              <option value="">Toutes les zones</option>
              <option value="A">Zone A — Grandes villes</option>
              <option value="B">Zone B — Villes secondaires</option>
              <option value="C">Zone C — Rural</option>
            </Select>
            <Select name="max_price" label="Budget">
              <option value="">Sans limite</option>
              <option value="2000000">Jusqu’à 2 M XAF</option>
              <option value="5000000">Jusqu’à 5 M XAF</option>
              <option value="8000000">Jusqu’à 8 M XAF</option>
              <option value="12000000">Jusqu’à 12 M XAF</option>
            </Select>
            <button type="submit" className={`${primaryBtn} md:w-auto`}>
              <SearchIcon />
              Rechercher
            </button>
          </div>
        )}

        {tab === 'hire' && (
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <label className="block min-w-0 flex-1">
              <span className={labelCls}>Ville</span>
              <input name="city" type="text" placeholder="ex. Douala" className={fieldCls} />
            </label>
            <Select name="hire_type" label="Formule">
              <option value="">Avec ou sans chauffeur</option>
              <option value="self_drive">Sans chauffeur</option>
              <option value="with_driver">Avec chauffeur</option>
            </Select>
            <Select name="max_price" label="Budget par jour">
              <option value="">Sans limite</option>
              <option value="15000">Jusqu’à 15 000 XAF</option>
              <option value="25000">Jusqu’à 25 000 XAF</option>
              <option value="50000">Jusqu’à 50 000 XAF</option>
              <option value="100000">Jusqu’à 100 000 XAF</option>
            </Select>
            <button type="submit" className={`${primaryBtn} md:w-auto`}>
              <SearchIcon />
              Rechercher
            </button>
          </div>
        )}

        {tab === 'finance' && (
          <Panel text="Estimez votre mensualité, puis transmettez votre demande à nos IMF partenaires. La décision de financement leur appartient.">
            <button type="button" onClick={() => router.push('/apply')} className={primaryBtn}>Demander un financement</button>
            <button type="button" onClick={() => router.push('/calculator')} className={secondaryBtn}>Simuler une mensualité</button>
          </Panel>
        )}

        {tab === 'import' && (
          <Panel text="Import assisté depuis les enchères américaines : devis détaillé, suivi logistique et dédouanement.">
            <button type="button" onClick={() => router.push('/imports/request')} className={primaryBtn}>Demander un devis</button>
            <button type="button" onClick={() => router.push('/imports')} className={secondaryBtn}>Voir les offres</button>
          </Panel>
        )}

        {tab === 'sell' && (
          <Panel text="Publiez votre véhicule avec une estimation de prix, ou mettez-le en location.">
            <button type="button" onClick={() => router.push('/sell')} className={primaryBtn}>Vendre mon véhicule</button>
            <button type="button" onClick={() => router.push('/me/hire-listings/new')} className={secondaryBtn}>Mettre en location</button>
          </Panel>
        )}
      </form>
    </div>
  );
}

function Panel({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <p className="max-w-md text-sm leading-relaxed text-slate-600">{text}</p>
      <div className="flex flex-col gap-2.5 sm:flex-row">{children}</div>
    </div>
  );
}
