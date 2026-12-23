import { hirePhotoSrc } from '@/lib/hire-photos';
import { shapeHireMedia, type HireQuery } from '@/lib/hire-query';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatNumber, formatXAF } from '@/lib/format';
import Link from '@/i18n/Link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import { supabaseAdmin } from '@/lib/auth/server';
import { shapeListingMedia } from '@/lib/listing-query';
import type { ListingQuery } from '@/lib/listing-query';
import type { Listing, HireListing } from '@/lib/types';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ComparePage');
  return {
    title: t('compareVehicles'),
  };
}

export default async function ComparePage(
  props: {
    searchParams: Promise<{ ids?: string; type?: string }>;
  }
) {
  const t = await getTranslations('ComparePage');
  const locale = await getLocale();
  const FUEL_FR: Record<string, string> = {
    petrol: t('petrol'), diesel: t('diesel'), electric: t('electric'), hybrid: t('hybrid'), other: t('other'),
  };
  const searchParams = await props.searchParams;
  const ids = (searchParams.ids ?? '').split(',').filter(Boolean);
  if (ids.length < 2) notFound();

  const isHire = searchParams.type === 'hire';

  if (isHire) {
    const query = supabaseAdmin
      .from('hire_listings')
      .select('*, owner:profiles!owner_id(full_name, is_verified), media:hire_listing_media(*)')
      .in('id', ids)
      .eq('status', 'published');
    // Main photo first, as on the rental pages.
    const { data } = await (shapeHireMedia(query as unknown as HireQuery) as unknown as typeof query);
    const listings = (data ?? []) as unknown as HireListing[];
    if (listings.length < 2) notFound();

    return (
      <>
        <Navbar />
        <main className="container-page py-8">
          <h1 className="mb-6 text-3xl font-semibold text-brand-navy">{t('compareRentalVehicles')}</h1>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left p-3 bg-slate-50 rounded-tl-lg w-40"></th>
                  {listings.map((l) => (
                    <th key={l.id} className="p-3 bg-slate-50 text-center min-w-[200px]">
                      <Link href={`/hire/${l.id}`} className="text-brand-navy hover:text-brand-green font-bold">
                        {l.year} {l.make} {l.model}
                      </Link>
                      {l.media && l.media.length > 0 && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={hirePhotoSrc(l.media[0].id)}
                          alt={`${l.make} ${l.model}`}
                          className="w-full h-32 object-cover rounded-lg mt-2"
                        />
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {([
                  [t('ratePerDay'), (l: HireListing) => formatXAF(l.daily_rate, locale)],
                  [t('ratePerWeek'), (l: HireListing) => l.weekly_rate ? formatXAF(l.weekly_rate, locale) : '—'],
                  [t('ratePerMonth'), (l: HireListing) => l.monthly_rate ? formatXAF(l.monthly_rate, locale) : '—'],
                  [t('deposit'), (l: HireListing) => formatXAF(l.deposit_amount, locale)],
                  [t('fuel'), (l: HireListing) => FUEL_FR[l.fuel_type] ?? l.fuel_type],
                  [t('gearbox'), (l: HireListing) => l.transmission === 'automatic' ? t('automatic') : t('manual')],
                  [t('seats'), (l: HireListing) => String(l.seats)],
                  [t('city'), (l: HireListing) => l.city],
                  [t('zone'), (l: HireListing) => l.zone],
                  [t('rentalType'), (l: HireListing) => l.hire_type === 'self_drive' ? t('selfdrive') : l.hire_type === 'with_driver' ? t('withDriver') : t('both')],
                  [t('insuranceIncluded'), (l: HireListing) => l.insurance_included ? t('yes') : t('no')],
                  [t('verifiedOwner'), (l: HireListing) => l.owner?.is_verified ? t('yes') : t('no')],
                ] as [string, (l: HireListing) => string][]).map(([label, fn]) => (
                  <tr key={label}>
                    <td className="p-3 font-semibold text-slate-600">{label}</td>
                    {listings.map((l) => (
                      <td key={l.id} className="p-3 text-center text-slate-800">{fn(l)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Listing comparison
  // The comparison table reads across the whole vehicle spec, so this one keeps
  // the wide select — but it renders `media[0]` as the thumbnail, so the embed
  // still has to be ordered and photo-only.
  const comparisonQuery = supabaseAdmin
    .from('listings')
    .select('*, vehicle:vehicles(*), media:media_assets(*), seller:profiles!seller_id(full_name, is_verified)')
    .in('id', ids)
    .eq('status', 'published');

  const { data } = await (shapeListingMedia(
    comparisonQuery as unknown as ListingQuery,
    { mediaLimit: 1 }
  ) as unknown as typeof comparisonQuery);
  const listings = (data ?? []) as unknown as Listing[];
  if (listings.length < 2) notFound();

  return (
    <>
      <Navbar />
      <main className="container-page py-8">
        <h1 className="mb-6 text-3xl font-semibold text-brand-navy">{t('compareVehicles')}</h1>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left p-3 bg-slate-50 rounded-tl-lg w-40"></th>
                {listings.map((l) => (
                  <th key={l.id} className="p-3 bg-slate-50 text-center min-w-[200px]">
                    <Link href={`/listings/${l.id}`} className="text-brand-navy hover:text-brand-green font-bold">
                      {l.vehicle ? `${l.vehicle.year} ${l.vehicle.make} ${l.vehicle.model}` : t('vehicle')}
                    </Link>
                    {l.media && l.media.length > 0 && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={`/api/files/thumb/${l.media[0].id}`}
                        alt={t('vehicle')}
                        className="w-full h-32 object-cover rounded-lg mt-2"
                      />
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {([
                [t('price'), (l: Listing) => formatXAF(l.asking_price, locale)],
                [t('year'), (l: Listing) => l.vehicle ? String(l.vehicle.year) : '—'],
                [t('mileage'), (l: Listing) => l.vehicle ? `${formatNumber(l.vehicle.mileage_km, locale)} km` : '—'],
                [t('fuel'), (l: Listing) => l.vehicle ? (FUEL_FR[l.vehicle.fuel_type] ?? l.vehicle.fuel_type) : '—'],
                [t('gearbox'), (l: Listing) => l.vehicle ? (l.vehicle.transmission === 'automatic' ? t('automatic') : t('manual')) : '—'],
                [t('engine'), (l: Listing) => l.vehicle?.engine_cc ? `${l.vehicle.engine_cc} cc` : '—'],
                [t('seats'), (l: Listing) => l.vehicle?.seats ? String(l.vehicle.seats) : '—'],
                [t('colour'), (l: Listing) => l.vehicle?.color ?? '—'],
                [t('grade'), (l: Listing) => l.vehicle?.condition_grade ?? '—'],
                [t('zone'), (l: Listing) => l.zone],
                [t('city'), (l: Listing) => l.city ?? '—'],
                [t('financingAvailable'), (l: Listing) => l.financeable ? t('yes') : t('no')],
                [t('verifiedSeller'), (l: Listing) => l.seller?.is_verified ? t('yes') : t('no')],
              ] as [string, (l: Listing) => string][]).map(([label, fn]) => (
                <tr key={label}>
                  <td className="p-3 font-semibold text-slate-600">{label}</td>
                  {listings.map((l) => (
                    <td key={l.id} className="p-3 text-center text-slate-800">{fn(l)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <Footer />
    </>
  );
}
