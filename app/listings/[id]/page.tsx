import { languageAlternates } from '@/i18n/server';
import { localizePath } from '@/i18n/routing';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate, formatNumber, formatXAF, formatXAFShort } from '@/lib/format';
import { notFound } from 'next/navigation';
import { rowOrNull } from '@/lib/query-result';
import Link from '@/i18n/Link';
import { SITE_URL } from '@/lib/site';
import type { Metadata } from 'next';
import Navbar from '../../(components)/Navbar';
import Footer from '../../(components)/Footer';
import ZoneBadge from '../../(components)/ZoneBadge';
import FavouriteButton from '../../(components)/FavouriteButton';
import ViewTracker from '../../(components)/ViewTracker';
import { supabaseAdmin, getCurrentUser } from '@/lib/auth/server';
import { shapeListingMedia } from '@/lib/listing-query';
import { fetchDocumentsFor } from '@/lib/documents.server';
import type { ListingQuery } from '@/lib/listing-query';
import type { Inspection, Listing } from '@/lib/types';
import FinancingCalculator from '../../(components)/FinancingCalculator';
import WhatsAppContactButton from '../../(components)/WhatsAppContactButton';
import WhatsAppShareButton from '../../(components)/WhatsAppShareButton';
import CompareButton from '../../(components)/CompareButton';
import SellerTrustBadge from '../../(components)/SellerTrustBadge';
import ReviewCard from '../../(components)/ReviewCard';
import ReviewForm from '../../(components)/ReviewForm';
import ChatWidget from '../../(components)/ChatWidget';
import InsuranceQuoteWidget from '../../(components)/InsuranceQuoteWidget';
import PhotoGallery from '../../(components)/PhotoGallery';
import JsonLd from '../../(components)/JsonLd';
import SocialShareButtons from '../../(components)/SocialShareButtons';
import { ListingTrustBadges } from '../../(components)/TrustLabelBadges';
import InspectionRequestForm from '../../(components)/InspectionRequestForm';
import VehicleCallbackForm from '../../(components)/VehicleCallbackForm';

type PublicListing = Listing & {
  inspections?: Inspection[];
};

async function getListing(id: string): Promise<PublicListing | null> {
  const query = supabaseAdmin
    .from('listings')
    .select('*, vehicle:vehicles(*), media:media_assets(*), seller:profiles!seller_id(is_verified, full_name, phone, avg_rating, total_reviews, dealers:dealers!profile_id(verified)), inspections(*)')
    .eq('id', id)
    .eq('status', 'published');

  // The gallery and the OpenGraph image both take `media[0]`, so the seller's
  // chosen lead photo has to come back first — and a video must not stand in
  // for it. No limit: the gallery wants every photo, in order.
  const shaped = shapeListingMedia(
    query as unknown as ListingQuery,
    {}
  ) as unknown as typeof query;

  const data = rowOrNull(await shaped.single(), 'listings/[id]');
  if (!data) return null;

  // Fetched separately — documents is polymorphic and cannot be embedded. This
  // is what lets the "Documents revus" badge be earned per listing rather than
  // implied by publication.
  const listing = data as unknown as PublicListing;
  listing.documents = (await fetchDocumentsFor('listing', id)).map((doc) => ({
    id: doc.id,
    doc_type: doc.doc_type,
    filename: doc.filename,
    verified: doc.verified,
  }));
  return listing;
}

interface ReviewData {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  created_at: string;
  reviewer?: { full_name: string | null };
  response?: { comment: string; created_at: string; responder?: { full_name: string | null } } | null;
}

async function getReviews(sellerId: string): Promise<ReviewData[]> {
  const { data } = await supabaseAdmin
    .from('reviews')
    .select('*, reviewer:profiles!reviewer_id(full_name), response:review_responses(comment, created_at, responder:profiles!responder_id(full_name))')
    .eq('reviewed_id', sellerId)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(10);
  return ((data ?? []) as unknown as (ReviewData & { response: ReviewData['response'][] | ReviewData['response'] })[]).map((r) => ({
    ...r,
    response: Array.isArray(r.response) && r.response.length > 0 ? r.response[0] : null,
  }));
}

// ─── Dynamic SEO metadata ──────────────────────────────────────────────────────

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const t = await getTranslations('ListingsPage');
  const locale = await getLocale();
  const params = await props.params;
  const listing = await getListing(params.id);
  if (!listing) return { title: t('listingNotFound') };

  const v = listing.vehicle;
  const priceStr = formatXAFShort(listing.asking_price, locale);

  const title = v
    ? `${v.year} ${v.make} ${v.model} — ${priceStr} | MotoPayee`
    : t('vehicleListingMotopayee', { priceStr });

  const description = [
    v ? `${v.make} ${v.model} ${v.year}` : t('vehicle'),
    v ? `${formatNumber(v.mileage_km, locale)} km` : null,
    t('zoneCameroon', { zone: listing.zone }),
    t('price', { priceStr }),
    listing.financeable ? t('financingAvailableThroughMotopayee') : null,
    t('listingReviewedByMotopayee'),
  ].filter(Boolean).join(' · ');

  const imageUrl = listing.media && listing.media.length > 0
    ? `/api/files/thumb/${listing.media[0].id}`
    : undefined;

  return {
    alternates: await languageAlternates(`/listings/${listing.id}`),
    // Already ends in "| MotoPayee" for social cards; skip the layout template.
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      ...(imageUrl ? { images: [{ url: imageUrl, width: 1200, height: 630 }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

function getLatestInspection(listing: PublicListing): Inspection | null {
  const inspections = listing.inspections ?? [];
  if (inspections.length === 0) return null;
  return [...inspections].sort((a, b) => (
    new Date(b.inspected_at ?? b.created_at).getTime() - new Date(a.inspected_at ?? a.created_at).getTime()
  ))[0];
}

export default async function ListingDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const t = await getTranslations('ListingsPage');
  const locale = await getLocale();
  const FUEL_FR: Record<string, string> = {
    petrol: t('petrol'), diesel: t('diesel'), electric: t('electric'), hybrid: t('hybrid'), other: t('other'),
  };
  const params = await props.params;
  const [listing, user] = await Promise.all([
    getListing(params.id),
    getCurrentUser().catch(() => null),
  ]);
  if (!listing) notFound();

  const reviews = await getReviews(listing.seller_id);

  // Check if buyer has saved this listing
  let isFavourited = false;
  if (user?.role === 'buyer') {
    const { data: fav } = await supabaseAdmin
      .from('favourites')
      .select('id')
      .eq('user_id', user.id)
      .eq('listing_id', listing.id)
      .maybeSingle();
    isFavourited = !!fav;
  }

  const v = listing.vehicle;
  const vehicleLabel = v ? `${v.year} ${v.make} ${v.model}` : t('thisVehicle');
  const hasInspection = Boolean(v?.condition_grade);
  const latestInspection = getLatestInspection(listing);

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Vehicle',
        name: v ? `${v.year} ${v.make} ${v.model}` : t('vehicle'),
        brand: { '@type': 'Brand', name: v?.make ?? '' },
        model: v?.model ?? '',
        modelDate: String(v?.year ?? ''),
        mileageFromOdometer: v ? { '@type': 'QuantitativeValue', value: v.mileage_km, unitCode: 'KMT' } : undefined,
        fuelType: v?.fuel_type ?? undefined,
        vehicleTransmission: v?.transmission ?? undefined,
        color: v?.color ?? undefined,
        offers: {
          '@type': 'Offer',
          price: listing.asking_price,
          priceCurrency: 'XAF',
          availability: 'https://schema.org/InStock',
          seller: {
            '@type': 'Organization',
            name: listing.seller?.full_name ?? 'MotoPayee',
          },
        },
        image: listing.media?.[0] ? `${SITE_URL}/api/files/thumb/${listing.media[0].id}` : undefined,
      }} />
      <Navbar />
      <ViewTracker listingId={listing.id} />
      <main className="container-page py-8 lg:py-10">
        <nav aria-label={t('breadcrumb')} className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-brand-navy">{t('home')}</Link>
          <span aria-hidden className="text-slate-300">/</span>
          <Link href="/listings" className="hover:text-brand-navy">{t('buy')}</Link>
          {v && (
            <>
              <span aria-hidden className="text-slate-300">/</span>
              <Link href={`/listings?make=${encodeURIComponent(v.make)}`} className="hover:text-brand-navy">{v.make}</Link>
            </>
          )}
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Media */}
          <div className="lg:col-span-7">
            <PhotoGallery
              photos={(listing.media ?? []).map((m) => ({
                id: m.id,
                src: `/api/files/thumb/${m.id}`,
                alt: v ? `${v.make} ${v.model}` : t('vehicle'),
              }))}
            />
          </div>

          {/* Info */}
          <div className="space-y-4 lg:col-span-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-2xl font-semibold text-brand-navy sm:text-3xl">
                {v ? `${v.year} ${v.make} ${v.model}` : t('vehicle')}
              </h1>
              <div className="flex items-center gap-2 flex-shrink-0">
                <CompareButton item={{ id: listing.id, type: 'listing', label: v ? `${v.year} ${v.make} ${v.model}` : t('vehicle'), image: listing.media?.[0] ? `/api/files/thumb/${listing.media[0].id}` : undefined }} />
                <ZoneBadge zone={listing.zone} />
                <FavouriteButton
                  listingId={listing.id}
                  initialSaved={isFavourited}
                  isAuthenticated={!!user}
                />
              </div>
            </div>

            {/* Seller trust badge */}
            <SellerTrustBadge
              isVerified={listing.seller?.is_verified ?? false}
              avgRating={listing.seller?.avg_rating ?? null}
              totalReviews={listing.seller?.total_reviews ?? 0}
            />

            <ListingTrustBadges listing={listing} />

            {/* Price */}
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center justify-between mb-2">
                <p className="text-3xl font-semibold tracking-tight text-slate-900 tabular">{formatXAF(listing.asking_price, locale)}</p>

              </div>
              {/* The estimated range is not published. See ListingCard: the model
                  values every vehicle from one base price, so this range said the
                  same thing about a Corolla and a Mercedes. It is still stored and
                  still shown to staff. */}
            </div>

            {/* Financing badge */}
            {listing.financeable && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-green-800 font-semibold text-sm">{t('thisVehicleIsEligibleFor')}</p>
                <p className="text-green-600 text-xs mt-1">
                  {t('subjectToChecksAndApproval')}
                </p>
              </div>
            )}
            {!listing.financeable && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-amber-800 font-semibold text-sm">{t('financingIsNotAvailableFor')}</p>
                <p className="text-amber-700 text-xs mt-1">
                  {t('youCanOnlyApplyThrough')}
                </p>
              </div>
            )}

            {/* Vehicle specs */}
            {v && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: t('mileage'), value: `${formatNumber(v.mileage_km, locale)} km` },
                  { label: t('fuel'), value: FUEL_FR[v.fuel_type] ?? v.fuel_type },
                  { label: t('gearbox'), value: v.transmission === 'automatic' ? 'Automatique' : 'Manuelle' },
                  { label: t('colour'), value: v.color ?? '—' },
                  { label: t('engineSize'), value: v.engine_cc ? `${v.engine_cc} cc` : '—' },
                  { label: t('seats'), value: v.seats ? `${v.seats}` : '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                    <p className="text-xs text-slate-500 mb-0.5">{label}</p>
                    <p className="font-medium text-slate-900 capitalize">{value}</p>
                  </div>
                ))}
              </div>
            )}

            {listing.description && (
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-1">{t('description')}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{listing.description}</p>
                {locale === 'en' && <p className="mt-2 text-xs text-slate-400">{t('sellerTextNote')}</p>}
              </div>
            )}

            {/* CTA */}
            <div className="pt-2 space-y-3">
              {listing.financeable ? (
                <Link
                  href={`/me/applications/new?listing=${listing.id}`}
                  className="block w-full text-center bg-brand-green text-white font-semibold py-3 rounded-lg hover:bg-brand-green-dark transition shadow-sm"
                >
                  {t('applyForFinancing')}
                </Link>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm font-medium text-slate-600">
                  {t('financingIsOnlyAvailableOn')}
                </div>
              )}
              {listing.seller?.phone && (
                <WhatsAppContactButton
                  phone={listing.seller.phone}
                  message={t('helloIAmInterestedIn', { part: v ? `${v.year} ${v.make} ${v.model}` : t('vehicle2') })}
                  label={t('contactOnWhatsapp')}
                  surface="listing"
                  listingId={listing.id}
                  className="block w-full text-center bg-[#25D366] text-white font-semibold py-3 rounded-lg hover:bg-[#1da851] transition flex items-center justify-center gap-2"
                />
              )}
              <div className="flex gap-2 flex-wrap">
                <WhatsAppShareButton
                  text={t('takeALookOnMotopayee', { part: v ? `${v.year} ${v.make} ${v.model}` : t('vehicle2'), url: `${SITE_URL}${localizePath(`/listings/${listing.id}`, locale)}` })}
                />
                <SocialShareButtons
                  url={`${SITE_URL}/listings/${listing.id}`}
                  title={v ? t('onMotopayee', { year: v.year, make: v.make, model: v.model }) : t('vehicleOnMotopayee')}
                  compact
                />
              </div>
              <VehicleCallbackForm
                vehicleLabel={vehicleLabel}
                listingId={listing.id}
                defaultName={user?.name ?? ''}
              />
              <ChatWidget
                otherUserId={listing.seller_id}
                otherUserName={listing.seller?.full_name ?? t('seller')}
                listingId={listing.id}
              />
              {!hasInspection && (
                <InspectionRequestForm
                  listingId={listing.id}
                  vehicleLabel={vehicleLabel}
                  defaultName={user?.name ?? ''}
                />
              )}
            </div>

            {/* Insurance */}
            <InsuranceQuoteWidget
              vehicleValueXaf={listing.asking_price}
              listingId={listing.id}
            />

            {/* Financing calculator */}
            {listing.financeable && (
              <div className="pt-2">
                <FinancingCalculator
                  defaultPrice={listing.asking_price}
                  defaultZone={listing.zone}
                  defaultConditionGrade={listing.vehicle?.condition_grade ?? undefined}
                  defaultPriceBand={listing.price_band ?? undefined}
                  compact
                />
              </div>
            )}
          </div>
        </div>

        {latestInspection && (
          <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{t('motopayeeInspectionSummary')}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {t('reportDated', { value: formatDate(latestInspection.inspected_at, locale) })}
                </p>
              </div>
              <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-brand-navy">
                {t('grade', { conditiongrade: latestInspection.condition_grade })}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{t('condition')}</p>
                <p className="mt-1 text-lg font-bold text-slate-900">{t('grade', { conditiongrade: latestInspection.condition_grade })}</p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{t('financing')}</p>
                <p className={`mt-1 text-lg font-bold ${latestInspection.financeable ? 'text-green-700' : 'text-amber-700'}`}>
                  {latestInspection.financeable ? t('eligible') : t('notEligible')}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{t('estimatedRepairs')}</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {latestInspection.repair_estimate_low || latestInspection.repair_estimate_high
                    ? `${formatXAF(latestInspection.repair_estimate_low ?? 0, locale)} - ${formatXAF(latestInspection.repair_estimate_high ?? latestInspection.repair_estimate_low ?? 0, locale)}`
                    : t('notStated')}
                </p>
              </div>
            </div>

            {latestInspection.notes && (
              <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">{t('inspectorsNotes')}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">{latestInspection.notes}</p>
              </div>
            )}
          </section>
        )}

        {/* Reviews section */}
        <div className="mt-10">
          <h2 className="text-lg font-bold text-slate-900 mb-4">
            {t('reviewsOfTheSeller', { reviews: reviews.length })}
          </h2>
          {reviews.length > 0 ? (
            <div className="space-y-3 mb-6">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 mb-6">{t('noReviewsForThisSeller')}</p>
          )}
          {user && user.id !== listing.seller_id && (
            <ReviewForm
              entityType="listing"
              entityId={listing.id}
              reviewedId={listing.seller_id}
            />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
