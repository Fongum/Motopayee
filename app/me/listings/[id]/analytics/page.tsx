import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate, formatNumber } from '@/lib/format';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { redirect, notFound } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getListingAnalytics, type ListingAnalytics } from '@/lib/listing-analytics.server';
import Link from '@/i18n/Link';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AccountPage');
  return {
    title: t('listingStatistics'),
  };
}

interface DayData { date: string; count: number }

async function getAnalytics(listingId: string, sellerId: string): Promise<ListingAnalytics | null> {
  const { data: listing } = await supabaseAdmin
    .from('listings')
    .select('id')
    .eq('id', listingId)
    .eq('seller_id', sellerId)
    .single();

  if (!listing) return null;
  return getListingAnalytics(listingId);
}

/** Simple SVG bar chart — no dependencies */
function BarChart({ data, label, color = '#1a3a6b' }: { data: DayData[]; label: (d: DayData) => string; color?: string }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  const W = 600;
  const H = 120;
  const barW = W / data.length - 2;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 120 }}>
      {data.map((d, i) => {
        const h = Math.max(2, (d.count / max) * (H - 20));
        const x = i * (W / data.length) + 1;
        const y = H - h;
        return (
          <g key={d.date}>
            <rect
              x={x} y={y} width={barW} height={h}
              rx={2}
              fill={d.count > 0 ? color : '#e5e7eb'}
            />
            {d.count > 0 && (
              <title>{label(d)}</title>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default async function ListingAnalyticsPage(props: { params: Promise<{ id: string }> }) {
  const t = await getTranslations('AccountPage');
  const locale = await getLocale();
  const params = await props.params;
  const user = await getCurrentUser();
  if (!user || !['seller_individual', 'seller_dealer'].includes(user.role)) redirect(await localePath('/login'));

  const analytics = await getAnalytics(params.id, user.id);
  if (!analytics) notFound();

  const { total_views, views_7d, favourites_count, contacts_30d, contacts_7d, contact_clicks_30d, by_day, contacts_by_day } = analytics;

  // Label first day and last day of chart
  const firstDay = by_day[0]?.date ? formatDate(by_day[0].date, locale, { day: 'numeric', month: 'short' }) : '';
  const lastDay = by_day[29]?.date ? formatDate(by_day[29].date, locale, { day: 'numeric', month: 'short' }) : '';

  const STATS = [
    {
      label: t('totalViews'),
      value: total_views,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      ),
      color: 'bg-blue-50 text-[#1a3a6b] border-blue-100',
    },
    {
      label: t('last7Days'),
      value: views_7d,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      ),
      color: 'bg-green-50 text-[#3d9e3d] border-green-100',
    },
    {
      label: t('favourites'),
      value: favourites_count,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
      color: 'bg-red-50 text-red-600 border-red-100',
    },
    {
      label: t('contacts30DaysIn7', { contacts7d: contacts_7d }),
      value: contacts_30d,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
      color: 'bg-emerald-50 text-[#25D366] border-emerald-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/me/listings/${params.id}`} className="text-sm text-[#1a3a6b] hover:text-[#3d9e3d]">
          {t('myListing')}
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{t('statistics')}</h1>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STATS.map(({ label, value, icon, color }) => (
          <div key={label} className={`flex items-center gap-4 p-5 bg-white rounded-2xl border ${color}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
              {icon}
            </div>
            <div>
              <p className="text-2xl font-extrabold text-gray-900">{formatNumber(value, locale)}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="text-base font-bold text-gray-900 mb-1">{t('viewsLast30Days')}</h2>
        <p className="text-xs text-gray-400 mb-5">{t('eachBarShowsOneDays')}</p>
        <BarChart data={by_day} label={(d) => t('dayViews', { date: formatDate(d.date, locale), count: d.count })} />
        <div className="flex justify-between text-xs text-gray-400 mt-2">
          <span>{firstDay}</span>
          <span>{lastDay}</span>
        </div>
      </div>

      {/* Contacts chart */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="text-base font-bold text-gray-900 mb-1">{t('contactsLast30Days')}</h2>
        <p className="text-xs text-gray-400 mb-5">
          {t('uniqueBuyersWhoClickedTo', { contactclicks30d: contact_clicks_30d })}
        </p>
        <BarChart data={contacts_by_day} label={(d) => t('dayContacts', { date: formatDate(d.date, locale), count: d.count })} color="#25D366" />
        <div className="flex justify-between text-xs text-gray-400 mt-2">
          <span>{firstDay}</span>
          <span>{lastDay}</span>
        </div>
      </div>

      {/* Tips */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
        <p className="text-sm font-semibold text-amber-800 mb-2">{t('tipsToGetSeenMore')}</p>
        <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
          <li>{t('addClearDaylightPhotosFrom')}</li>
          <li>{t('replyQuicklyToInterestedBuyers')}</li>
          <li>{t('compareYourPriceWithListings')}</li>
        </ul>
      </div>
    </div>
  );
}
