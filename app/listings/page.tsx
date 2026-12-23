import { Suspense } from 'react';
import Link from '@/i18n/Link';
import type { Metadata } from 'next';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import ListingCard from '../(components)/ListingCard';
import FilterChips from '../(components)/FilterChips';
import PageHeader from '../(components)/PageHeader';
import EmptyState from '../(components)/EmptyState';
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

export const metadata: Metadata = {
  title: 'Véhicules à vendre',
  description: 'Parcourez des annonces revues par MotoPayee au Cameroun. Filtrez par marque, zone, prix, kilométrage et carburant. Inspection et éligibilité au financement indiquées par annonce.',
  openGraph: {
    title: 'Acheter un véhicule au Cameroun — MotoPayee',
    description: 'Marketplace automobile au Cameroun. Annonces revues, prix transparents, financement soumis à l\'accord d\'un partenaire.',
    type: 'website',
  },
};

// ─── Filter chip labels ───────────────────────────────────────────────────────

const FUEL_FR: Record<string, string> = {
  petrol: 'Essence', diesel: 'Diesel', electric: 'Électrique', hybrid: 'Hybride', other: 'Autre',
};
const SORT_FR: Record<string, string> = {
  newest: 'Plus récents', price_asc: 'Prix croissant', price_desc: 'Prix décroissant', mileage: 'Km le plus bas',
};
const CHIP_LABELS: Record<string, string | ((value: string) => string)> = {
  make: (v) => `Marque : ${v}`,
  zone: (v) => `Zone ${v}`,
  min_price: (v) => `Prix min : ${Number(v).toLocaleString('fr-FR')} XAF`,
  max_price: (v) => `Prix max : ${Number(v).toLocaleString('fr-FR')} XAF`,
  sort: (v) => `Tri : ${SORT_FR[v] ?? v}`,
  min_year: (v) => `Année min : ${v}`,
  max_year: (v) => `Année max : ${v}`,
  max_mileage: (v) => `Km max : ${Number(v).toLocaleString('fr-FR')}`,
  fuel_type: (v) => `Carburant : ${FUEL_FR[v] ?? v}`,
  condition_grade: (v) => `Grade : ${v}`,
  financeable: () => 'Finançable uniquement',
};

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
  const searchParams = await props.searchParams;
  const params = parseListingSearch(searchParams);
  const page = params.page;
  const { listings, total, failed } = await getListings(params);
  const totalPages = Math.ceil(total / LISTINGS_PAGE_SIZE);
  const hasFilters = Object.keys(CHIP_LABELS).some((k) => k !== 'sort' && searchParams[k]);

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
          title="Véhicules à vendre"
          crumbs={[{ href: '/listings', label: 'Acheter' }]}
          description={
            total > 0
              ? `${total} annonce${total > 1 ? 's' : ''} revue${total > 1 ? 's' : ''} par MotoPayee. Inspection et éligibilité au financement sont indiquées sur chaque annonce.`
              : 'Annonces revues par MotoPayee. L’inspection, la vérification et l’éligibilité au financement sont indiquées sur chaque annonce.'
          }
          actions={<Link href="/sell" className="btn-secondary">Vendre un véhicule</Link>}
        />

        <div className="container-page py-8">
          {/* Filters — wrapped in Suspense because SearchFilters uses useSearchParams */}
          <Suspense fallback={<div className="h-24 bg-white rounded-lg border border-slate-200 mb-6" />}>
            <div className="mb-6">
              <SearchFilters total={total} />
            </div>
          </Suspense>

          {/* Active filter chips */}
          <FilterChips basePath="/listings" searchParams={searchParams} labels={CHIP_LABELS} />

          {/* Grid */}
          {listings.length === 0 ? (
            failed ? (
              <EmptyState
                tone="error"
                title="Recherche momentanément indisponible"
                description="Un incident technique nous empêche de charger les véhicules. Réessayez dans un instant."
              />
            ) : hasFilters ? (
              <EmptyState
                title="Aucun véhicule ne correspond à ces critères"
                description="Élargissez votre budget ou retirez un filtre pour voir plus d’annonces."
                action={{ href: '/listings', label: 'Effacer les filtres' }}
              />
            ) : (
              <EmptyState
                title="Les premières annonces sont en cours de vérification"
                description="Chaque véhicule est revu par notre équipe avant d’être publié. Revenez bientôt, ou demandez un import depuis les États-Unis."
                action={{ href: '/imports/request', label: 'Demander un import' }}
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
                <a
                  href={pageHref(page - 1)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium bg-white hover:bg-slate-50 hover:border-slate-400 transition flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Précédent
                </a>
              )}
              <div className="flex gap-1">
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const p = page <= 3 ? i + 1 : page - 2 + i;
                  if (p < 1 || p > totalPages) return null;
                  return (
                    <a
                      key={p}
                      href={pageHref(p)}
                      className={`w-9 h-9 flex items-center justify-center rounded-lg tabular text-sm font-semibold transition ${
                        p === page
                          ? 'bg-brand-navy text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {p}
                    </a>
                  );
                })}
              </div>
              {page < totalPages && (
                <a
                  href={pageHref(page + 1)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium bg-white hover:bg-slate-50 hover:border-slate-400 transition flex items-center gap-2"
                >
                  Suivant
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </a>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
