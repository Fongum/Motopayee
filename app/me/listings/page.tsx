import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate, formatXAF } from '@/lib/format';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import Link from '@/i18n/Link';
import type { Listing } from '@/lib/types';
import { PORTAL_LIST_LIMIT } from '@/lib/portal-lists';

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  ownership_submitted: 'bg-yellow-100 text-yellow-700',
  ownership_verified: 'bg-blue-100 text-blue-700',
  media_done: 'bg-blue-100 text-blue-700',
  inspection_scheduled: 'bg-purple-100 text-purple-700',
  inspected: 'bg-purple-100 text-purple-700',
  pricing_review: 'bg-orange-100 text-orange-700',
  published: 'bg-green-100 text-green-700',
  sold: 'bg-green-100 text-green-800',
  withdrawn: 'bg-gray-100 text-gray-500',
};

export default async function SellerListingsPage() {
  const t = await getTranslations('AccountPage');
  const locale = await getLocale();
  const STATUS_LABELS: Record<string, string> = {
    draft: t('draft'),
    ownership_submitted: t('ownershipDocumentsSubmitted'),
    ownership_verified: t('ownershipVerified'),
    media_done: t('photosAvailable'),
    inspection_scheduled: t('inspectionScheduled'),
    inspected: t('inspected'),
    pricing_review: t('priceReview'),
    published: t('published'),
    sold: t('sold'),
    withdrawn: t('withdrawn'),
  };
  const user = await getCurrentUser();
  if (!user || !['seller_individual', 'seller_dealer'].includes(user.role)) redirect(await localePath('/login'));

  // A dealer's inventory is the one portal list that realistically grows past
  // the point where an unbounded select stops returning everything.
  const { data: listings, count: totalListings } = await supabaseAdmin
    .from('listings')
    .select('*, vehicle:vehicles(make, model, year)', { count: 'exact' })
    .eq('seller_id', user.id)
    .order('created_at', { ascending: false })
    .limit(PORTAL_LIST_LIMIT);

  const items = (listings ?? []) as unknown as Listing[];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('myListings')}</h1>
          <p className="text-gray-500 text-sm mt-1">
            {t('other8', { totalListings: totalListings ?? items.length })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {user.role === 'seller_dealer' && (
            <Link
              href="/me/listings/bulk"
              className="bg-gray-100 text-gray-700 text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-200"
            >
              {t('bulkUpload')}
            </Link>
          )}
          <Link
            href="/me/listings/new"
            className="bg-[#3d9e3d] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#2d8a2d] transition shadow-sm"
          >
            {t('newListing2')}
          </Link>
        </div>
      </div>

      {totalListings !== null && totalListings > items.length && (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t('latestListingsOnly', { shown: items.length, total: totalListings })}
        </p>
      )}

      {items.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
          <p className="text-gray-500 mb-4">{t('youHaveNoListingsYet')}</p>
          <Link href="/me/listings/new" className="text-[#1a3a6b] hover:text-[#3d9e3d] text-sm">
            {t('createMyFirstListing')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((listing) => {
            const v = listing.vehicle as { make: string; model: string; year: number } | undefined;
            return (
              <Link
                key={listing.id}
                href={`/me/listings/${listing.id}`}
                className="block bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-sm transition"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {v ? `${v.year} ${v.make} ${v.model}` : t('vehicle')}
                    </p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {formatXAF(listing.asking_price, locale)}
                      {' '}{t('zone', { zone: listing.zone })}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {t('createdOn', { value: formatDate(listing.created_at, locale) })}
                    </p>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap ${STATUS_COLORS[listing.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {STATUS_LABELS[listing.status] ?? listing.status}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
