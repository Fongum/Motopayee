import Link from 'next/link';
import Image from 'next/image';
import Navbar from './(components)/Navbar';
import Footer from './(components)/Footer';
import ListingCarousel from './(components)/ListingCarousel';
import HireCarousel from './(components)/HireCarousel';
import HeroSearch from './(components)/HeroSearch';
import RecommendationCarousel from './(components)/RecommendationCarousel';
import { supabaseAdmin } from '@/lib/auth/server';
import { LISTING_CAROUSEL_SELECT, shapeListingMedia } from '@/lib/listing-query';
import type { ListingQuery } from '@/lib/listing-query';
import { shapeHireMedia } from '@/lib/hire-query';
import type { HireQuery } from '@/lib/hire-query';
import type { HireListing } from '@/lib/types';
import { BRAND } from '@/lib/brand-colors';

// ─── Data fetching ────────────────────────────────────────────────────────────

async function getLatestListings(limit = 14) {
  const query = supabaseAdmin
    .from('listings')
    .select(LISTING_CAROUSEL_SELECT)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(limit);

  const { data } = await (shapeListingMedia(
    query as unknown as ListingQuery,
    { mediaLimit: 1 }
  ) as unknown as typeof query);
  return data ?? [];
}

async function getFinanceableListings(limit = 10) {
  const query = supabaseAdmin
    .from('listings')
    .select(LISTING_CAROUSEL_SELECT)
    .eq('status', 'published')
    .eq('financeable', true)
    .order('created_at', { ascending: false })
    .limit(limit);

  const { data } = await (shapeListingMedia(
    query as unknown as ListingQuery,
    { mediaLimit: 1 }
  ) as unknown as typeof query);
  return data ?? [];
}

async function getHireListings(limit = 10) {
  // HireCarousel reads only these fields and never touches the owner, so the
  // `*` and the profile join were both dead weight on the homepage.
  const query = supabaseAdmin
    .from('hire_listings')
    .select('id, make, model, year, city, daily_rate, hire_type, availability, media:hire_listing_media(id, storage_path, bucket, display_order)')
    .eq('status', 'published')
    .eq('availability', 'available')
    .order('created_at', { ascending: false })
    .limit(limit);

  const { data } = await (shapeHireMedia(query as unknown as HireQuery) as unknown as typeof query);
  return (data ?? []) as unknown as HireListing[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAKES = [
  'Toyota', 'Honda', 'Nissan', 'Hyundai',
  'Mercedes', 'BMW', 'Peugeot', 'Renault',
  'Mitsubishi', 'Kia', 'Volkswagen', 'Ford',
];

// One stroke-icon set, one colour. Paths are 24×24, drawn at 1.6 stroke.
const ICON = {
  search: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
  key: 'M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z',
  tag: 'M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z',
  bank: 'M3 10l9-6 9 6M5 10v8m4-8v8m6-8v8m4-8v8M3 21h18',
  globe: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  check: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  chart: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  clipboard: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4',
  chat: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
  arrow: 'M13 7l5 5m0 0l-5 5m5-5H6',
} as const;

function Icon({ d, className = 'h-5 w-5' }: { d: string; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d={d} />
    </svg>
  );
}

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${light ? 'text-emerald-300/90' : 'text-brand-green'}`}>
      {children}
    </p>
  );
}

const SERVICES = [
  { href: '/listings', title: 'Acheter', desc: 'Des annonces revues avant publication, avec une estimation de prix.', icon: ICON.search },
  { href: '/hire', title: 'Louer', desc: 'À la journée, la semaine ou le mois — avec ou sans chauffeur.', icon: ICON.key },
  { href: '/sell', title: 'Vendre', desc: 'Publiez votre véhicule avec une valeur de marché estimée.', icon: ICON.tag },
  { href: '/apply', title: 'Financer', desc: 'Simulez une mensualité et déposez votre demande auprès d’IMF partenaires.', icon: ICON.bank },
  { href: '/imports', title: 'Importer', desc: 'Import assisté depuis les États-Unis : devis, transport, dédouanement.', icon: ICON.globe },
];

const ASSURANCES = [
  { title: 'Chaque annonce est revue', desc: 'Notre équipe contrôle chaque annonce avant sa mise en ligne.', icon: ICON.clipboard },
  { title: 'Un prix expliqué', desc: 'Une estimation de valeur de marché (MVE) accompagne les annonces.', icon: ICON.chart },
  { title: 'Des statuts affichés', desc: 'Inspection et vérification des documents sont indiquées annonce par annonce.', icon: ICON.check },
  { title: 'Un interlocuteur', desc: 'Une équipe joignable sur WhatsApp, du premier contact à la remise des clés.', icon: ICON.chat },
];

const STEPS = [
  {
    title: 'Acheter',
    href: '/listings',
    cta: 'Voir les véhicules',
    steps: ['Choisissez parmi des annonces revues', 'Vérifiez votre éligibilité au financement', 'Déposez vos documents — réponse sous 72 h'],
  },
  {
    title: 'Louer',
    href: '/hire',
    cta: 'Voir les locations',
    steps: ['Trouvez un véhicule disponible dans votre ville', 'Choisissez vos dates, avec ou sans chauffeur', 'Réservez en ligne et récupérez le véhicule'],
  },
  {
    title: 'Vendre',
    href: '/sell',
    cta: 'Publier une annonce',
    steps: ['Décrivez votre véhicule et ajoutez des photos', 'Recevez une estimation de valeur de marché', 'Notre équipe revoit l’annonce puis la publie'],
  },
];

const PARTNERS = [
  { href: '/dealers', title: 'Concessionnaires', desc: 'Publiez votre stock et recevez des demandes suivies par notre équipe.' },
  { href: '/rental-partners', title: 'Loueurs', desc: 'Mettez votre flotte en location et gérez les réservations en ligne.' },
  { href: '/finance-partners', title: 'Institutions de microfinance', desc: 'Recevez des demandes de crédit auto déjà documentées.' },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const [latest, financeable, hireListings] = await Promise.all([
    getLatestListings(14),
    getFinanceableListings(10),
    getHireListings(10),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const toCarousel = (arr: any[]) => arr as Parameters<typeof ListingCarousel>[0]['listings'];
  const hasInventory = latest.length > 0 || financeable.length > 0 || hireListings.length > 0;

  return (
    <>
      <Navbar />
      <main>

        {/* ─── HERO ─────────────────────────────────────────────────── */}
        <section className="relative isolate overflow-hidden bg-brand-navy-dark">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_85%_10%,rgba(43,128,28,0.18),transparent_60%)]" />
          <div className="mx-auto max-w-7xl px-4 pb-28 pt-14 sm:px-6 sm:pt-16 lg:px-8 lg:pb-36 lg:pt-20">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <Eyebrow light>Marketplace automobile · Cameroun</Eyebrow>
                <h1 className="mt-5 text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-[3.5rem]">
                  Votre prochain véhicule, acheté en confiance.
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  Achetez, louez, vendez ou importez sur une seule plateforme. Des annonces revues,
                  des prix expliqués, et un financement étudié par des IMF partenaires.
                </p>
                <ul className="mt-8 grid max-w-xl gap-x-6 gap-y-2.5 text-sm text-slate-300 sm:grid-cols-2">
                  {['Annonces revues avant publication', 'Estimation de valeur de marché', 'Location avec ou sans chauffeur', 'Import assisté depuis les USA'].map((t) => (
                    <li key={t} className="flex items-center gap-2.5">
                      <svg className="h-4 w-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
                      </svg>
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-white/10 lg:aspect-[5/4]">
                  <Image
                    src="/car-hero.webp"
                    alt="Véhicule aux couleurs de MotoPayee"
                    fill
                    priority
                    sizes="(min-width: 1024px) 600px, 100vw"
                    className="object-cover object-[68%_center]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-navy-dark/40 via-transparent to-transparent" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Search panel straddles the hero edge */}
        <section className="relative z-10 -mt-20 px-4 sm:px-6 lg:-mt-24 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <HeroSearch makes={MAKES} />
          </div>
        </section>

        {/* ─── SERVICES ───────────────────────────────────────────────── */}
        <section className="px-4 pb-20 pt-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="max-w-2xl">
              <Eyebrow>Une plateforme, cinq services</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold text-brand-navy sm:text-4xl">Tout le parcours automobile, au même endroit</h2>
            </div>
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-5">
              {SERVICES.map((svc) => (
                <Link
                  key={svc.href}
                  href={svc.href}
                  className="group flex flex-col bg-white p-6 transition-colors last:sm:col-span-2 hover:bg-slate-50 lg:p-7 last:lg:col-span-1"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-brand-navy transition-colors group-hover:border-brand-green/40 group-hover:text-brand-green">
                    <Icon d={svc.icon} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-brand-navy">{svc.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{svc.desc}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-green">
                    Découvrir
                    <Icon d={ICON.arrow} className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ─── INVENTORY ──────────────────────────────────────────────── */}
        <section className="border-t border-slate-200 bg-slate-50 px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem] space-y-14">
            {latest.length > 0 && (
              <ListingCarousel listings={toCarousel(latest)} title="Dernières annonces" seeAllHref="/listings" accent={BRAND.green} />
            )}
            {hireListings.length > 0 && (
              <HireCarousel listings={hireListings} title="Disponibles à la location" seeAllHref="/hire" accent={BRAND.green} />
            )}
            {financeable.length > 0 && (
              <ListingCarousel listings={toCarousel(financeable)} title="Éligibles au financement" seeAllHref="/listings?financeable=true" accent={BRAND.green} />
            )}

            <RecommendationCarousel />

            {!hasInventory && (
              <div className="grid items-center gap-8 rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 lg:grid-cols-5">
                <div className="lg:col-span-3">
                  <Eyebrow>Lancement</Eyebrow>
                  <h2 className="mt-3 text-2xl font-semibold text-brand-navy sm:text-3xl">Les premières annonces sont en cours de vérification</h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
                    Chaque véhicule est revu par notre équipe avant d’apparaître ici. Vous vendez un véhicule ou gérez une flotte ?
                    Publiez dès maintenant et soyez parmi les premiers vendeurs visibles.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row lg:col-span-2 lg:justify-end">
                  <Link href="/sell" className="inline-flex items-center justify-center rounded-lg bg-brand-green px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-green-dark">
                    Publier une annonce
                  </Link>
                  <Link href="/imports/request" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-brand-navy transition hover:bg-slate-50">
                    Demander un import
                  </Link>
                </div>
              </div>
            )}

            {/* Browse by make */}
            <div>
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-xl font-semibold text-brand-navy">Parcourir par marque</h2>
                <Link href="/listings" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-green hover:text-brand-green-dark">
                  Toutes les annonces
                  <Icon d={ICON.arrow} className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {MAKES.map((make) => (
                  <Link
                    key={make}
                    href={`/listings?make=${make}`}
                    className="group flex items-center justify-between bg-white px-5 py-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-brand-navy"
                  >
                    {make}
                    <svg className="h-4 w-4 text-slate-300 transition-colors group-hover:text-brand-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ─── HOW IT WORKS ───────────────────────────────────────────── */}
        <section className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <Eyebrow>Comment ça marche</Eyebrow>
                <h2 className="mt-3 text-3xl font-semibold text-brand-navy sm:text-4xl">Un parcours clair, du début à la fin</h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  Que vous achetiez, louiez ou vendiez, chaque étape est expliquée et suivie par notre équipe.
                </p>
              </div>
              <div className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 md:grid-cols-3 lg:col-span-8">
                {STEPS.map((flow) => (
                  <div key={flow.title} className="flex flex-col bg-white p-7">
                    <h3 className="text-lg font-semibold text-brand-navy">{flow.title}</h3>
                    <ol className="mt-6 flex-1 space-y-5">
                      {flow.steps.map((s, i) => (
                        <li key={s} className="flex gap-4">
                          <span className="tabular w-6 shrink-0 pt-px text-sm font-semibold text-brand-green">0{i + 1}</span>
                          <span className="text-sm leading-relaxed text-slate-600">{s}</span>
                        </li>
                      ))}
                    </ol>
                    <Link href={flow.href} className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-brand-navy hover:text-brand-green">
                      {flow.cta}
                      <Icon d={ICON.arrow} className="h-4 w-4" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ─── TRUST ──────────────────────────────────────────────────── */}
        <section className="bg-brand-navy-dark px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] items-center gap-14 lg:grid-cols-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-white/10">
              <Image src="/team-desk.webp" alt="L’équipe MotoPayee autour d’un ordinateur affichant la plateforme" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
            </div>
            <div>
              <Eyebrow light>Pourquoi MotoPayee</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">La confiance se construit à chaque étape</h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-400">
                Nous disons clairement ce qui a été vérifié et ce qui ne l’a pas été. L’inspection et la vérification des documents
                ne sont pas systématiques : elles sont affichées sur les annonces concernées.
              </p>
              <dl className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
                {ASSURANCES.map((a) => (
                  <div key={a.title}>
                    <dt className="flex items-center gap-3 text-sm font-semibold text-white">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-emerald-300 ring-1 ring-white/10">
                        <Icon d={a.icon} className="h-[18px] w-[18px]" />
                      </span>
                      {a.title}
                    </dt>
                    <dd className="mt-3 text-sm leading-relaxed text-slate-400">{a.desc}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/trust" className="mt-10 inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-emerald-300">
                Comprendre nos labels de confiance
                <Icon d={ICON.arrow} className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* ─── PROFESSIONALS ──────────────────────────────────────────── */}
        <section className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <Eyebrow>Professionnels</Eyebrow>
                <h2 className="mt-3 text-3xl font-semibold text-brand-navy sm:text-4xl">Développez votre activité avec MotoPayee</h2>
              </div>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {PARTNERS.map((p) => (
                <Link key={p.href} href={p.href} className="group rounded-2xl border border-slate-200 p-7 transition hover:border-slate-300 hover:shadow-card-hover">
                  <h3 className="text-lg font-semibold text-brand-navy">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{p.desc}</p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-green">
                    En savoir plus
                    <Icon d={ICON.arrow} className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ─── FINAL CTA ────────────────────────────────────────────── */}
        <section className="px-4 pb-24 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[76rem] flex-col items-start justify-between gap-8 rounded-2xl bg-slate-50 px-8 py-12 ring-1 ring-slate-200 sm:px-12 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-2xl font-semibold text-brand-navy sm:text-3xl">Prêt à trouver votre véhicule ?</h2>
              <p className="mt-2 text-sm text-slate-600">Créez un compte gratuit pour enregistrer vos recherches et suivre vos demandes.</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/listings" className="inline-flex items-center justify-center rounded-lg bg-brand-green px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-green-dark">
                Voir les véhicules
              </Link>
              <Link href="/register" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-brand-navy transition hover:bg-slate-100">
                Créer un compte
              </Link>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
