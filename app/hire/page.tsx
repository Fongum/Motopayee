import { languageAlternates } from '@/i18n/server';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatNumber } from '@/lib/format';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import HireCard from '../(components)/HireCard';
import FilterChips from '../(components)/FilterChips';
import PageHeader from '../(components)/PageHeader';
import EmptyState from '../(components)/EmptyState';
import Link from '@/i18n/Link';
import HireSearchFilters from './SearchFilters';
import { supabaseAdmin } from '@/lib/auth/server';
import { reportError } from '@/lib/error-reporting';
import {
  HIRE_CARD_SELECT,
  HIRE_PAGE_SIZE,
  applyHireSearch,
  hireRange,
  parseHireSearch,
} from '@/lib/hire-query';
import type { HireQuery, HireSearchParams, RawHireParams } from '@/lib/hire-query';
import type { HireListing } from '@/lib/types';
import LeadCaptureForm from '../(components)/LeadCaptureForm';
import { campaignNameFromSearch, leadSourceFromSearch } from '@/lib/campaigns';

export async function generateMetadata(props: { searchParams: Promise<RawHireParams> }): Promise<Metadata> {
  const t = await getTranslations('HirePage');
  const filtered = Object.keys(await props.searchParams).length > 0;
  return {
    // Filtered and paginated addresses are not versions of the plain page.
    ...(filtered ? {} : { alternates: await languageAlternates('/hire') }),
    title: t('vehiclesForRent'),
    description: t('rentAVehicleInCameroon'),
    openGraph: {
      title: t('vehicleRentalInCameroonMotopayee'),
      description: t('findTheRightVehicleTo'),
      type: 'website',
    },
  };
}

// ─── Filter chip labels ───────────────────────────────────────────────────────

async function getHireListings(params: HireSearchParams) {
  const [from, to] = hireRange(params.page);

  const query = supabaseAdmin
    .from('hire_listings')
    .select(HIRE_CARD_SELECT, { count: 'exact' })
    .eq('status', 'published');

  // Shared with GET /api/hire, so the filters the endpoint accepts are the
  // filters this page honours.
  const shaped = applyHireSearch(query as unknown as HireQuery, params) as unknown as typeof query;
  const { data, count, error } = await shaped.range(from, to);

  if (error) {
    reportError(error, { source: 'hire/browse', route: '/hire' });
    return { listings: [] as HireListing[], total: 0, failed: true };
  }

  return { listings: (data ?? []) as unknown as HireListing[], total: count ?? 0, failed: false };
}

export default async function HirePage(props: { searchParams: Promise<RawHireParams> }) {
  const t = await getTranslations('HirePage');
  const locale = await getLocale();
  const FUEL_FR: Record<string, string> = {
    petrol: t('petrol'), diesel: t('diesel'), electric: t('electric'), hybrid: t('hybrid'), other: t('other'),
  };
  const HIRE_TYPE_FR: Record<string, string> = {
    self_drive: t('selfdrive'), with_driver: t('withDriver'), both: t('withOrWithoutDriver2'),
  };
  const HIRE_SORT_FR: Record<string, string> = {
    price_asc: t('priceLowToHigh'), price_desc: t('priceHighToLow'),
  };
  const CHIP_LABELS: Record<string, string | ((value: string) => string)> = {
    city: (v) => t('city', { v }),
    make: (v) => t('make', { v }),
    zone: (v) => t('zone2', { v }),
    hire_type: (v) => t('type2', { v: HIRE_TYPE_FR[v] ?? v }),
    max_price: (v) => t('maxPricedayXaf', { v: formatNumber(Number(v), locale) }),
    fuel_type: (v) => t('fuel2', { v: FUEL_FR[v] ?? v }),
    min_seats: (v) => t('minSeats', { v }),
    sort: (v) => t('sort', { v: HIRE_SORT_FR[v] ?? v }),
    available: () => t('availableOnly'),
  };
  const searchParams = await props.searchParams;
  const params = parseHireSearch(searchParams);
  const page = params.page;
  const { listings, total, failed } = await getHireListings(params);
  const totalPages = Math.ceil(total / HIRE_PAGE_SIZE);
  const campaignName = campaignNameFromSearch(searchParams, 'Rental owner page');
  const source = leadSourceFromSearch(searchParams);

  function pageHref(p: number) {
    const sp = new URLSearchParams(searchParams as Record<string, string>);
    sp.set('page', String(p));
    return `/hire?${sp.toString()}`;
  }

  return (
    <>
      <Navbar />
      <main className="bg-slate-50 min-h-screen">
        {/* Header */}
        <PageHeader
          title={t('vehiclesForRent')}
          crumbs={[{ href: '/hire', label: t('rent') }]}
          description={t('byTheDayWeekOr')}
          actions={<Link href="#mettre-en-location" className="btn-secondary">{t('putAVehicleUpFor')}</Link>}
        />

        <div className="container-page py-8">
          {/* Filters */}
          <Suspense fallback={<div className="h-24 bg-white rounded-xl border border-slate-200 mb-6" />}>
            <div className="mb-6">
              <HireSearchFilters total={failed ? null : total} />
            </div>
          </Suspense>

          {/* Active filter chips */}
          <FilterChips basePath="/hire" searchParams={searchParams} labels={CHIP_LABELS} />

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
                title={t('noVehiclesMatchTheseCriteria')}
                description={t('newVehiclesAreAddedOnce')}
                action={{ href: '/hire', label: t('seeAllRentals') }}
              />
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {listings.map((listing) => (
                <HireCard key={listing.id} listing={listing} />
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
                      className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-semibold transition ${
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

        <section id="mettre-en-location" className="scroll-mt-20 border-t border-slate-200 bg-white">
          <div className="container-page grid gap-10 py-16 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="eyebrow">{t('ownersAndRentalCompanies')}</p>
              <h2 className="mt-3 text-2xl font-semibold text-brand-navy sm:text-3xl">{t('doYouHaveAVehicle')}</h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
                {t('leaveYourDetailsOurTeam')}
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                {[t('reviewedByOurTeamBefore'), t('bookingsTrackedOnThePlatform'), t('feesStatedUpFront')].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <svg className="h-4 w-4 shrink-0 text-brand-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
                    </svg>
                    {t}
                  </li>
                ))}
              </ul>
              <Link href="/rental-partners" className="mt-6 inline-flex text-sm font-medium text-brand-green hover:text-brand-green-dark">
                {t('seeTheRentalPartnerProgramme')}
              </Link>
            </div>
            <div className="card p-6 lg:col-span-6">
              <LeadCaptureForm
                leadType="rental_owner"
                source={source}
                compact
                campaignName={campaignName}
                defaultInterest={t('iWouldLikeToRent')}
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
