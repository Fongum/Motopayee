import { languageAlternates } from '@/i18n/server';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatNumber } from '@/lib/format';
import { Suspense } from 'react';
import Link from '@/i18n/Link';
import type { Metadata } from 'next';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import ListingCard from '../(components)/ListingCard';
import FilterChips from '../(components)/FilterChips';
import PageHeader from '../(components)/PageHeader';
import EmptyState from '../(components)/EmptyState';
import VehicleRequest from '../(components)/VehicleRequest';
import { requestFromSearch } from '@/lib/vehicle-request';
import SearchFilters from './SearchFilters';
import { supabaseAdmin } from '@/lib/auth/server';
import { reportError } from '@/lib/error-reporting';
import {
  LISTINGS_PAGE_SIZE,
  LISTING_CARD_SELECT,
  applyListingSearch,
  listingRange,
  parseListingSearch,
} from '@/lib/listing-query';
import type { ListingQuery, ListingSearchParams, RawSearchParams } from '@/lib/listing-query';
import type { Listing } from '@/lib/types';

// ─── SEO Metadata ─────────────────────────────────────────────────────────────

export async function generateMetadata(props: { searchParams: Promise<RawSearchParams> }): Promise<Metadata> {
  const t = await getTranslations('ListingsPage');
  const filtered = Object.keys(await props.searchParams).length > 0;
  return {
    // Filtered and paginated addresses are not versions of the plain page.
    ...(filtered ? {} : { alternates: await languageAlternates('/listings') }),
    title: t('vehiclesForSale'),
    description: t('browseListingsReviewedByMotopayee'),
    openGraph: {
      title: t('buyAVehicleInCameroon'),
      description: t('cameroonsVehicleMarketplaceReviewedListings'),
      type: 'website',
    },
  };
}

// ─── Filter chip labels ───────────────────────────────────────────────────────

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getListings(params: ListingSearchParams) {
  const [from, to] = listingRange(params.page);

  const query = supabaseAdmin
    .from('listings')
    .select(LISTING_CARD_SELECT, { count: 'exact' })
    .eq('status', 'published');

  // One query: the vehicle filters ride the inner join declared in the select.
  // A card shows a single thumbnail, so only the primary photo is embedded.
  const shaped = applyListingSearch(
    query as unknown as ListingQuery,
    params,
    { mediaLimit: 1 }
  ) as unknown as typeof query;

  const { data, count, error } = await shaped.range(from, to);

  if (error) {
    reportError(error, { route: '/listings', context: 'browse query' });
    return { listings: [] as Listing[], total: 0, failed: true };
  }

  return { listings: (data ?? []) as unknown as Listing[], total: count ?? 0, failed: false };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ListingsPage(props: { searchParams: Promise<RawSearchParams> }) {
  const t = await getTranslations('ListingsPage');
  const locale = await getLocale();
  const FUEL_FR: Record<string, string> = {
    petrol: t('petrol'), diesel: t('diesel'), electric: t('electric'), hybrid: t('hybrid'), other: t('other'),
  };
  const SORT_FR: Record<string, string> = {
    newest: t('newest'), price_asc: t('priceLowToHigh'), price_desc: t('priceHighToLow'), mileage: t('lowestMileage'),
  };
  const CHIP_LABELS: Record<string, string | ((value: string) => string)> = {
    make: (v) => t('make', { v }),
    zone: (v) => t('zone', { v }),
    min_price: (v) => t('minPriceXaf', { v: formatNumber(Number(v), locale) }),
    max_price: (v) => t('maxPriceXaf', { v: formatNumber(Number(v), locale) }),
    sort: (v) => t('sort', { v: SORT_FR[v] ?? v }),
    min_year: (v) => t('from', { v }),
    max_year: (v) => t('to', { v }),
    max_mileage: (v) => t('maxKm', { v: formatNumber(Number(v), locale) }),
    fuel_type: (v) => t('fuel2', { v: FUEL_FR[v] ?? v }),
    condition_grade: (v) => t('grade2', { v }),
    financeable: () => t('financingAvailableOnly'),
  };
  const searchParams = await props.searchParams;
  const params = parseListingSearch(searchParams);
  const page = params.page;
  const { listings, total, failed } = await getListings(params);
  const totalPages = Math.ceil(total / LISTINGS_PAGE_SIZE);
  const hasFilters = Object.keys(CHIP_LABELS).some((k) => k !== 'sort' && searchParams[k]);

  // Nothing is for sale at all, so there is nothing to filter either.
  const noStock = !failed && total === 0 && !hasFilters;
  const noMatch = !failed && total === 0 && hasFilters;

  // Build pagination href
  function pageHref(p: number) {
    const sp = new URLSearchParams(searchParams as Record<string, string>);
    sp.set('page', String(p));
    return `/listings?${sp.toString()}`;
  }

  return (
    <>
      <Navbar />
      <main className="bg-slate-50 min-h-screen">
        <PageHeader
          title={t('vehiclesForSale')}
          crumbs={[{ href: '/listings', label: t('buy') }]}
          description={
            total > 0
              ? t('resultSummary', { total })
              : noStock ? t('noStockText') : t('listingsReviewedByMotopayeeEach')
          }
          actions={<Link href="/sell" className="btn-secondary">{t('sellAVehicle')}</Link>}
        />

        {noStock && (
          <>
            <VehicleRequest />
            <div className="container-page grid gap-8 py-14 sm:grid-cols-3">
              {([['/hire', 'hire'], ['/imports', 'import'], ['/sell', 'sell']] as const).map(([href, key]) => (
                <div key={key}>
                  <h2 className="text-lg font-semibold text-brand-navy">
                    <Link href={href} className="underline decoration-slate-300 underline-offset-4 hover:decoration-brand-green">{t(`instead.${key}.title`)}</Link>
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(`instead.${key}.text`)}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {!noStock && (
        <div className="container-page py-8">
          {/* Filters — wrapped in Suspense because SearchFilters uses useSearchParams */}
          <Suspense fallback={<div className="h-24 bg-white rounded-lg border border-slate-200 mb-6" />}>
            <div className="mb-6">
              <SearchFilters total={failed ? null : total} />
            </div>
          </Suspense>

          {/* Active filter chips */}
          <FilterChips basePath="/listings" searchParams={searchParams} labels={CHIP_LABELS} />

          {/* Grid */}
          {listings.length === 0 ? (
            failed ? (
              <EmptyState
                tone="error"
                title={t('searchIsTemporarilyUnavailable')}
                description={t('aTechnicalProblemIsStopping')}
              />
            ) : (
              <EmptyState
                compact
                title={t('noVehiclesMatchTheseCriteria')}
                description={t('raiseYourBudgetOrRemove')}
                action={{ href: '/listings', label: t('clearFilters') }}
              />
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-2">
              {page > 1 && (
                <Link
                  href={pageHref(page - 1)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium bg-white hover:bg-slate-50 hover:border-slate-400 transition flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  {t('previous')}
                </Link>
              )}
              <div className="flex gap-1">
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const p = page <= 3 ? i + 1 : page - 2 + i;
                  if (p < 1 || p > totalPages) return null;
                  return (
                    <Link
                      key={p}
                      href={pageHref(p)}
                      className={`w-9 h-9 flex items-center justify-center rounded-lg tabular text-sm font-semibold transition ${
                        p === page
                          ? 'bg-brand-navy text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {p}
                    </Link>
                  );
                })}
              </div>
              {page < totalPages && (
                <Link
                  href={pageHref(page + 1)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium bg-white hover:bg-slate-50 hover:border-slate-400 transition flex items-center gap-2"
                >
                  {t('next')}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              )}
            </div>
          )}
        </div>
        )}

        {/* A search that finds nothing becomes a request, already filled in. */}
        {noMatch && <VehicleRequest key={JSON.stringify(searchParams)} title={t('askInstead')} request={requestFromSearch(params)} />}
      </main>
      <Footer />
    </>
  );
}
