import { hirePhotoSrc } from '@/lib/hire-photos';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatXAF } from '@/lib/format';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import Link from '@/i18n/Link';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { shapeHireMedia } from '@/lib/hire-query';
import type { HireQuery } from '@/lib/hire-query';
import type { HireListing } from '@/lib/types';
import { PORTAL_LIST_LIMIT } from '@/lib/portal-lists';

export default async function MyHireListingsPage() {
  const t = await getTranslations('AccountPage');
  const locale = await getLocale();
  const STATUS_FR: Record<string, { label: string; cls: string }> = {
    draft:          { label: t('draft'),      cls: 'bg-gray-100 text-gray-600' },
    pending_review: { label: t('pending'),     cls: 'bg-amber-100 text-amber-700' },
    published:      { label: t('published'),         cls: 'bg-green-100 text-green-700' },
    suspended:      { label: t('suspended'),       cls: 'bg-red-100 text-red-600' },
    withdrawn:      { label: t('withdrawn'),         cls: 'bg-gray-100 text-gray-500' },
  };
  const AVAIL_FR: Record<string, string> = {
    available: t('available'),
    hired_out: t('rentedOut'),
    maintenance: t('maintenance'),
    unavailable: t('unavailable'),
  };
  const user = await getCurrentUser();
  if (!user) redirect(await localePath('/login'));

  const query = supabaseAdmin
    .from('hire_listings')
    .select('*, media:hire_listing_media(id, storage_path, bucket, display_order)')
    .eq('owner_id', user.id)
    .neq('status', 'withdrawn')
    .order('created_at', { ascending: false })
    .limit(PORTAL_LIST_LIMIT);

  // The row thumbnail is `media[0]`, so the embed needs the same ordering the
  // public grid uses — otherwise an owner sees a different cover here than
  // buyers see on /hire.
  const shaped = shapeHireMedia(query as unknown as HireQuery) as unknown as typeof query;
  const { data } = await shaped;

  const listings = (data ?? []) as unknown as HireListing[];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">{t('myRentalVehicles')}</h1>
        <Link
          href="/me/hire-listings/new"
          className="bg-[#3d9e3d] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#2d8a2d] transition"
        >
          {t('new')}
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
          <p className="text-gray-500 mb-2">{t('youHaveNoRentalVehicles')}</p>
          <Link href="/me/hire-listings/new" className="text-[#3d9e3d] font-semibold hover:underline">
            {t('addAVehicle')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {listings.map((l) => {
            const st = STATUS_FR[l.status] ?? STATUS_FR.draft;
            return (
              <div key={l.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex gap-4">
                {/* Thumb */}
                <div className="w-28 h-20 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                  {l.media && l.media.length > 0 ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={hirePhotoSrc(l.media[0].id)}
                      alt={`${l.make} ${l.model}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">{t('noPhoto')}</div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                    <div>
                      <h3 className="font-bold text-gray-800 text-sm">{l.year} {l.make} {l.model}</h3>
                      <p className="text-xs text-gray-400">{t('day', { city: l.city, dailyrate: formatXAF(l.daily_rate, locale) })}</p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${st.cls}`}>{st.label}</span>
                      <span className="text-[10px] text-gray-400">{AVAIL_FR[l.availability]}</span>
                    </div>
                  </div>
                  {!l.media?.length && l.status !== 'suspended' && <p className="mt-1 text-sm text-amber-800">{t('photoNeeded')}</p>}
                  <div className="mt-1 flex gap-5">
                    {l.status !== 'suspended' && (
                      <Link href={`/me/hire-listings/${l.id}/photos`} className="py-2 text-sm font-medium text-brand-navy underline underline-offset-4">
                        {l.media?.length ? t('managePhotos') : t('addPhotos')}
                      </Link>
                    )}
                    {/* The public page only exists once the vehicle is published. */}
                    {l.status === 'published' && (
                      <Link href={`/hire/${l.id}`} className="py-2 text-sm font-medium text-brand-navy underline underline-offset-4">
                        {t('view')}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
