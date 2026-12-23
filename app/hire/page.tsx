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

export const metadata: Metadata = {
  title: 'Véhicules à louer',
  description: 'Louez un véhicule au Cameroun. Avec ou sans chauffeur, tarifs journaliers, hebdomadaires et mensuels. Véhicules vérifiés.',
  openGraph: {
    title: 'Location de véhicules au Cameroun — MotoPayee',
    description: 'Trouvez le véhicule idéal à louer. Tarifs transparents, propriétaires vérifiés.',
    type: 'website',
  },
};

// ─── Filter chip labels ───────────────────────────────────────────────────────

const FUEL_FR: Record<string, string> = {
  petrol: 'Essence', diesel: 'Diesel', electric: 'Électrique', hybrid: 'Hybride', other: 'Autre',
};
const HIRE_TYPE_FR: Record<string, string> = {
  self_drive: 'Sans chauffeur', with_driver: 'Avec chauffeur', both: 'Avec/Sans chauffeur',
};
const HIRE_SORT_FR: Record<string, string> = {
  price_asc: 'Prix croissant', price_desc: 'Prix décroissant',
};
const CHIP_LABELS: Record<string, string | ((value: string) => string)> = {
  city: (v) => `Ville : ${v}`,
  make: (v) => `Marque : ${v}`,
  zone: (v) => `Zone ${v}`,
  hire_type: (v) => `Type : ${HIRE_TYPE_FR[v] ?? v}`,
  max_price: (v) => `Prix max/jour : ${Number(v).toLocaleString('fr-FR')} XAF`,
  fuel_type: (v) => `Carburant : ${FUEL_FR[v] ?? v}`,
  min_seats: (v) => `Places min : ${v}+`,
  sort: (v) => `Tri : ${HIRE_SORT_FR[v] ?? v}`,
  available: () => 'Disponible uniquement',
};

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
          title="Véhicules à louer"
          crumbs={[{ href: '/hire', label: 'Louer' }]}
          description="À la journée, à la semaine ou au mois — avec ou sans chauffeur. Le statut de vérification du propriétaire est affiché sur chaque annonce."
          actions={<Link href="#mettre-en-location" className="btn-secondary">Mettre un véhicule en location</Link>}
        />

        <div className="container-page py-8">
          {/* Filters */}
          <Suspense fallback={<div className="h-24 bg-white rounded-xl border border-slate-200 mb-6" />}>
            <div className="mb-6">
              <HireSearchFilters total={total} />
            </div>
          </Suspense>

          {/* Active filter chips */}
          <FilterChips basePath="/hire" searchParams={searchParams} labels={CHIP_LABELS} />

          {/* Grid */}
          {listings.length === 0 ? (
            failed ? (
              <EmptyState
                tone="error"
                title="Recherche momentanément indisponible"
                description="Un incident technique nous empêche de charger les véhicules. Réessayez dans un instant."
              />
            ) : (
              <EmptyState
                title="Aucun véhicule disponible pour ces critères"
                description="De nouveaux véhicules sont ajoutés après vérification par notre équipe. Modifiez vos critères ou revenez bientôt."
                action={{ href: '/hire', label: 'Voir toutes les locations' }}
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
                      className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-semibold transition ${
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

        <section id="mettre-en-location" className="scroll-mt-20 border-t border-slate-200 bg-white">
          <div className="container-page grid gap-10 py-16 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="eyebrow">Propriétaires et loueurs</p>
              <h2 className="mt-3 text-2xl font-semibold text-brand-navy sm:text-3xl">Vous avez un véhicule à mettre en location ?</h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
                Laissez vos coordonnées : notre équipe vous rappelle pour vérifier le véhicule, fixer les conditions et publier l’annonce.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                {['Vérification par notre équipe avant publication', 'Réservations suivies sur la plateforme', 'Frais annoncés à l’avance'].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <svg className="h-4 w-4 shrink-0 text-brand-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
                    </svg>
                    {t}
                  </li>
                ))}
              </ul>
              <Link href="/rental-partners" className="mt-6 inline-flex text-sm font-medium text-brand-green hover:text-brand-green-dark">
                Découvrir le programme loueurs →
              </Link>
            </div>
            <div className="card p-6 lg:col-span-6">
              <LeadCaptureForm
                leadType="rental_owner"
                source={source}
                compact
                campaignName={campaignName}
                defaultInterest="Je veux mettre mon véhicule en location sur MotoPayee."
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
