import { getTranslations } from 'next-intl/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import Link from '@/i18n/Link';
import type { Metadata } from 'next';
import ListingCard from '../../(components)/ListingCard';
import { LISTING_CARD_SELECT, shapeListingMedia } from '@/lib/listing-query';
import type { ListingQuery } from '@/lib/listing-query';
import type { Listing } from '@/lib/types';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AccountPage');
  return {
    title: t('myFavourites'),
  };
}

export default async function FavouritesPage() {
  const t = await getTranslations('AccountPage');
  const user = await getCurrentUser();
  if (!user || user.role !== 'buyer') redirect(await localePath('/login'));

  // Same card shape as /listings, so the thumbnail here is the same primary
  // photo the buyer saw when they saved the vehicle.
  const favouritesQuery = supabaseAdmin
    .from('favourites')
    .select(`created_at, listing:listings(${LISTING_CARD_SELECT})`)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const shaped = shapeListingMedia(
    favouritesQuery as unknown as ListingQuery,
    { mediaLimit: 1, mediaPath: 'listing.media' }
  ) as unknown as typeof favouritesQuery;

  const { data: favRows } = await shaped;

  const listings = ((favRows ?? []) as unknown as { listing: Listing }[])
    .map((r) => r.listing)
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('myFavourites')}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {t('other3', { listings: listings.length })}
          </p>
        </div>
        <Link
          href="/listings"
          className="text-sm font-medium text-[#1a3a6b] border border-[#1a3a6b]/30 px-3 py-1.5 rounded-lg hover:bg-[#1a3a6b]/5 transition"
        >
          {t('browseListings')}
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <p className="text-gray-600 font-semibold mb-1">{t('noFavouritesYet')}</p>
          <p className="text-gray-400 text-sm mb-6">
            {t('saveAListingByClicking')}
          </p>
          <Link
            href="/listings"
            className="inline-flex items-center bg-[#3d9e3d] text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-[#2d8a2d] transition text-sm"
          >
            {t('browseVehicles')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
