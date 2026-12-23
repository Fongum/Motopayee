'use client';

import { useLocale, useTranslations } from 'next-intl';
import { formatDate, formatNumber, formatXAF } from '@/lib/format';
import Link from '@/i18n/Link';
import { useState } from 'react';

interface Stats {
  total: number;
  published: number;
  sold: number;
  draft: number;
  totalRevenue: number;
}

interface ListingRow {
  id: string;
  status: string;
  asking_price: number;
  created_at: string;
  vehicle: { make: string; model: string; year: number } | null;
}

interface Lead {
  id: string;
  buyer_name: string;
  vehicle: string | null;
  last_message_at: string;
}

interface PerformanceRow {
  listing_id: string;
  views: number;
  contacts: number;
  favourites: number;
}

interface Performance {
  days: number;
  totals: { views: number; contacts: number; favourites: number; contactRate: number };
  byListing: Record<string, PerformanceRow>;
  ignoredIds: string[];
  invisibleIds: string[];
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  published: 'bg-green-100 text-green-700',
  sold: 'bg-blue-100 text-blue-700',
  withdrawn: 'bg-red-100 text-red-600',
};

function vehicleLabel(listing: ListingRow | undefined, fallback: string): string {
  if (!listing?.vehicle) return fallback;
  return `${listing.vehicle.year} ${listing.vehicle.make} ${listing.vehicle.model}`;
}

export default function DealerDashboardClient({
  stats,
  listings,
  leads,
  performance,
}: {
  stats: Stats;
  listings: ListingRow[];
  leads: Lead[];
  performance: Performance;
}) {
  const t = useTranslations('AccountForm');
  const locale = useLocale();
  const STATUS_LABELS: Record<string, string> = {
    draft: t('draft'),
    ownership_submitted: t('titleSubmitted'),
    ownership_verified: t('titleVerified'),
    media_done: t('photosDone'),
    inspection_scheduled: t('inspectionScheduled'),
    inspected: t('inspected'),
    pricing_review: t('priceReview'),
    published: t('published'),
    sold: t('sold'),
    withdrawn: t('withdrawn'),
  };
  const [filter, setFilter] = useState<string>('all');

  const filtered = filter === 'all' ? listings : listings.filter((l) => l.status === filter);
  const byId = new Map(listings.map((l) => [l.id, l]));
  const { totals, days } = performance;
  const contactRate = `${Math.round(totals.contactRate * 100)}%`;

  const attention = [
    {
      key: 'ignored',
      title: t('viewedButNoContacts'),
      hint: t('peopleSeeTheseVehiclesBut'),
      ids: performance.ignoredIds,
      tone: 'border-amber-200 bg-amber-50',
      detail: (row: PerformanceRow) => t('other0Contacts', { views: row.views }),
    },
    {
      key: 'invisible',
      title: t('rarelyViewed'),
      hint: t('hardlyAnyoneSeesTheseVehicles'),
      ids: performance.invisibleIds,
      tone: 'border-gray-200 bg-gray-50',
      detail: (row: PerformanceRow) => t('otherInDays', { views: row.views, days }),
    },
  ].filter((group) => group.ids.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{t('dealerDashboard')}</h1>
        <Link
          href="/me/listings/new"
          className="bg-[#3d9e3d] text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-[#2d8a2d] transition"
        >
          {t('newListing')}
        </Link>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: t('allListings'), value: stats.total, color: 'text-gray-900' },
          { label: t('published2'), value: stats.published, color: 'text-[#3d9e3d]' },
          { label: t('sold2'), value: stats.sold, color: 'text-[#1a3a6b]' },
          { label: t('drafts'), value: stats.draft, color: 'text-gray-500' },
          { label: t('sales'), value: formatXAF(stats.totalRevenue, locale), color: 'text-[#f5a623]' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
            <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-gray-400 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Inventory */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">{t('stock')}</h2>
          <div className="flex gap-1">
            {['all', 'published', 'draft', 'sold'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-xs px-3 py-1.5 rounded-lg transition ${filter === f ? 'bg-[#1a3a6b] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {f === 'all' ? t('all') : STATUS_LABELS[f] ?? f}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-gray-400 p-6 text-center">{t('noListings')}</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map((l) => (
              <Link key={l.id} href={`/me/listings/${l.id}/analytics`} className="flex items-center justify-between p-4 hover:bg-gray-50 transition">
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {l.vehicle ? `${l.vehicle.year} ${l.vehicle.make} ${l.vehicle.model}` : t('vehicle')}
                  </p>
                  <p className="text-[10px] text-gray-400">
                    {formatDate(l.created_at, locale, { day: 'numeric', month: 'short', year: 'numeric' })}
                    {performance.byListing[l.id] && (
                      <>
                        {' '}{t('otherOther', { views: performance.byListing[l.id].views, contacts: performance.byListing[l.id].contacts })}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-gray-900">{formatXAF(l.asking_price, locale)}</span>
                  <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${STATUS_COLORS[l.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {STATUS_LABELS[l.status] ?? l.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 30-day demand */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-bold text-gray-900">{t('demandLastDays', { days })}</h2>
          <p className="text-[11px] text-gray-400">{t('publishedListingsOnly')}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: t('views'), value: formatNumber(totals.views, locale), color: 'text-[#1a3a6b]' },
            { label: t('uniqueBuyers'), value: formatNumber(totals.contacts, locale), color: 'text-[#25D366]' },
            { label: t('contactRate'), value: contactRate, color: 'text-[#3d9e3d]' },
            { label: t('favourites'), value: formatNumber(totals.favourites, locale), color: 'text-red-500' },
          ].map(({ label, value, color }) => (
            <div key={label} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
              <p className={`text-xl font-extrabold ${color}`}>{value}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
        {totals.views === 0 && (
          <p className="text-xs text-gray-400 mt-3">
            {t('noDataYetViewsAnd')}
          </p>
        )}
      </div>

      {/* What needs attention */}
      {attention.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {attention.map((group) => (
            <div key={group.key} className={`rounded-2xl border p-5 ${group.tone}`}>
              <h3 className="font-bold text-gray-900 text-sm">{group.title}</h3>
              <p className="text-[11px] text-gray-600 mt-1 mb-3">{group.hint}</p>
              <ul className="space-y-2">
                {group.ids.slice(0, 5).map((id) => (
                  <li key={id}>
                    <Link
                      href={`/me/listings/${id}/analytics`}
                      className="flex items-center justify-between gap-3 text-sm text-gray-800 hover:text-[#1a3a6b]"
                    >
                      <span className="font-medium truncate">{vehicleLabel(byId.get(id), t('vehicle'))}</span>
                      <span className="text-[11px] text-gray-500 whitespace-nowrap">
                        {group.detail(performance.byListing[id])}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {group.ids.length > 5 && (
                <p className="text-[11px] text-gray-500 mt-3">{t('more', { ids: group.ids.length - 5 })}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Recent leads */}
      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">{t('latestLeads')}</h2>
        </div>
        {leads.length === 0 ? (
          <p className="text-sm text-gray-400 p-6 text-center">{t('noMessagesReceived')}</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {leads.map((l) => (
              <Link key={l.id} href="/me/inbox" className="flex items-center justify-between p-4 hover:bg-gray-50 transition">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{l.buyer_name}</p>
                  {l.vehicle && <p className="text-[10px] text-gray-400">{l.vehicle}</p>}
                </div>
                <p className="text-[10px] text-gray-400">
                  {formatDate(l.last_message_at, locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
