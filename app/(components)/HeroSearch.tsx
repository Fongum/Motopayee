'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatXAF, formatXAFShort } from '@/lib/format';
import { useRouter } from '@/i18n/navigation';

const TABS = [
  { key: 'buy', action: '/listings' },
  { key: 'hire', action: '/hire' },
  { key: 'finance', action: '/apply' },
  { key: 'import', action: '/imports' },
  { key: 'sell', action: '/sell' },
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
  const t = useTranslations('Search');
  const locale = useLocale();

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
      <div role="tablist" aria-label={t('label')} className="flex overflow-x-auto border-b border-slate-200 px-2 [scrollbar-width:none]">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`relative shrink-0 px-4 py-3.5 text-sm font-medium transition-colors ${
              tab === item.key
                ? 'text-brand-navy after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-green'
                : 'text-slate-500 hover:text-brand-navy'
            }`}
          >
            {t(`tabs.${item.key}`)}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-4 sm:p-5">
        {tab === 'buy' && (
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <Select name="make" label={t('make')}>
              <option value="">{t('allMakes')}</option>
              {makes.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </Select>
            <Select name="zone" label={t('zone')}>
              <option value="">{t('allZones')}</option>
              <option value="A">{t('zoneA')}</option>
              <option value="B">{t('zoneB')}</option>
              <option value="C">{t('zoneC')}</option>
            </Select>
            <Select name="max_price" label={t('budget')}>
              <option value="">{t('noLimit')}</option>
              <option value="2000000">{t('upTo', { amount: formatXAFShort(2000000, locale) })}</option>
              <option value="5000000">{t('upTo', { amount: formatXAFShort(5000000, locale) })}</option>
              <option value="8000000">{t('upTo', { amount: formatXAFShort(8000000, locale) })}</option>
              <option value="12000000">{t('upTo', { amount: formatXAFShort(12000000, locale) })}</option>
            </Select>
            <button type="submit" className={`${primaryBtn} md:w-auto`}>
              <SearchIcon />
              {t('submit')}
            </button>
          </div>
        )}

        {tab === 'hire' && (
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <label className="block min-w-0 flex-1">
              <span className={labelCls}>{t('city')}</span>
              <input name="city" type="text" placeholder={t('cityPlaceholder')} className={fieldCls} />
            </label>
            <Select name="hire_type" label={t('hireType')}>
              <option value="">{t('anyDriver')}</option>
              <option value="self_drive">{t('selfDrive')}</option>
              <option value="with_driver">{t('withDriver')}</option>
            </Select>
            <Select name="max_price" label={t('budgetPerDay')}>
              <option value="">{t('noLimit')}</option>
              <option value="15000">{t('upTo', { amount: formatXAF(15000, locale) })}</option>
              <option value="25000">{t('upTo', { amount: formatXAF(25000, locale) })}</option>
              <option value="50000">{t('upTo', { amount: formatXAF(50000, locale) })}</option>
              <option value="100000">{t('upTo', { amount: formatXAF(100000, locale) })}</option>
            </Select>
            <button type="submit" className={`${primaryBtn} md:w-auto`}>
              <SearchIcon />
              {t('submit')}
            </button>
          </div>
        )}

        {tab === 'finance' && (
          <Panel text={t('financeText')}>
            <button type="button" onClick={() => router.push('/apply')} className={primaryBtn}>{t('financeApply')}</button>
            <button type="button" onClick={() => router.push('/calculator')} className={secondaryBtn}>{t('financeSimulate')}</button>
          </Panel>
        )}

        {tab === 'import' && (
          <Panel text={t('importText')}>
            <button type="button" onClick={() => router.push('/imports/request')} className={primaryBtn}>{t('importQuote')}</button>
            <button type="button" onClick={() => router.push('/imports')} className={secondaryBtn}>{t('importOffers')}</button>
          </Panel>
        )}

        {tab === 'sell' && (
          <Panel text={t('sellText')}>
            <button type="button" onClick={() => router.push('/sell')} className={primaryBtn}>{t('sellVehicle')}</button>
            <button type="button" onClick={() => router.push('/me/hire-listings/new')} className={secondaryBtn}>{t('sellHire')}</button>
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
