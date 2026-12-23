import Link from '@/i18n/Link';
import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { localePath } from '@/i18n/server';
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

const HERO_POINTS = ['reviewed', 'value', 'hire', 'imports'] as const;

const SERVICES = [
  { href: '/listings', key: 'buy', icon: ICON.search },
  { href: '/hire', key: 'hire', icon: ICON.key },
  { href: '/sell', key: 'sell', icon: ICON.tag },
  { href: '/apply', key: 'finance', icon: ICON.bank },
  { href: '/imports', key: 'imports', icon: ICON.globe },
] as const;

const ASSURANCES = [
  { key: 'reviewed', icon: ICON.clipboard },
  { key: 'price', icon: ICON.chart },
  { key: 'status', icon: ICON.check },
  { key: 'contact', icon: ICON.chat },
] as const;

const FLOWS = [
  { key: 'buy', href: '/listings' },
  { key: 'hire', href: '/hire' },
  { key: 'sell', href: '/sell' },
] as const;
const STEPS = ['s1', 's2', 's3'] as const;

const PARTNERS = [
  { href: '/dealers', key: 'dealers' },
  { href: '/rental-partners', key: 'rental' },
  { href: '/finance-partners', key: 'finance' },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  return {
    alternates: {
      canonical: await localePath('/'),
      languages: { fr: '/', en: '/en', 'x-default': '/' },
    },
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const t = await getTranslations('Home');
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
                <Eyebrow light>{t('heroEyebrow')}</Eyebrow>
                <h1 className="mt-5 text-4xl font-semibold leading-[1.08] text-white sm:text-5xl lg:text-[3.5rem]">
                  {t('heroTitle')}
                </h1>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  {t('heroText')}
                </p>
                <ul className="mt-8 grid max-w-xl gap-x-6 gap-y-2.5 text-sm text-slate-300 sm:grid-cols-2">
                  {HERO_POINTS.map((point) => (
                    <li key={point} className="flex items-center gap-2.5">
                      <svg className="h-4 w-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
                      </svg>
                      {t(`heroPoints.${point}`)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-white/10 lg:aspect-[5/4]">
                  <Image
                    src="/car-hero.webp"
                    alt={t('heroImageAlt')}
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
              <Eyebrow>{t('servicesEyebrow')}</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold text-brand-navy sm:text-4xl">{t('servicesTitle')}</h2>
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
                  <h3 className="mt-5 text-base font-semibold text-brand-navy">{t(`services.${svc.key}.title`)}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{t(`services.${svc.key}.desc`)}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-green">
                    {t('discover')}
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
              <ListingCarousel listings={toCarousel(latest)} title={t('latest')} seeAllHref="/listings" accent={BRAND.green} />
            )}
            {hireListings.length > 0 && (
              <HireCarousel listings={hireListings} title={t('availableHire')} seeAllHref="/hire" accent={BRAND.green} />
            )}
            {financeable.length > 0 && (
              <ListingCarousel listings={toCarousel(financeable)} title={t('financeable')} seeAllHref="/listings?financeable=true" accent={BRAND.green} />
            )}

            <RecommendationCarousel />

            {!hasInventory && (
              <div className="grid items-center gap-8 rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 lg:grid-cols-5">
                <div className="lg:col-span-3">
                  <Eyebrow>{t('launchEyebrow')}</Eyebrow>
                  <h2 className="mt-3 text-2xl font-semibold text-brand-navy sm:text-3xl">{t('launchTitle')}</h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
                    {t('launchText')}
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row lg:col-span-2 lg:justify-end">
                  <Link href="/sell" className="inline-flex items-center justify-center rounded-lg bg-brand-green px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-green-dark">
                    {t('publishListing')}
                  </Link>
                  <Link href="/imports/request" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-brand-navy transition hover:bg-slate-50">
                    {t('requestImport')}
                  </Link>
                </div>
              </div>
            )}

            {/* Browse by make */}
            <div>
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-xl font-semibold text-brand-navy">{t('browseByMake')}</h2>
                <Link href="/listings" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-green hover:text-brand-green-dark">
                  {t('allListings')}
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
                <Eyebrow>{t('howEyebrow')}</Eyebrow>
                <h2 className="mt-3 text-3xl font-semibold text-brand-navy sm:text-4xl">{t('howTitle')}</h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600">
                  {t('howText')}
                </p>
              </div>
              <div className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 md:grid-cols-3 lg:col-span-8">
                {FLOWS.map((flow) => (
                  <div key={flow.key} className="flex flex-col bg-white p-7">
                    <h3 className="text-lg font-semibold text-brand-navy">{t(`steps.${flow.key}.title`)}</h3>
                    <ol className="mt-6 flex-1 space-y-5">
                      {STEPS.map((s, i) => (
                        <li key={s} className="flex gap-4">
                          <span className="tabular w-6 shrink-0 pt-px text-sm font-semibold text-brand-green">0{i + 1}</span>
                          <span className="text-sm leading-relaxed text-slate-600">{t(`steps.${flow.key}.${s}`)}</span>
                        </li>
                      ))}
                    </ol>
                    <Link href={flow.href} className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-brand-navy hover:text-brand-green">
                      {t(`steps.${flow.key}.cta`)}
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
              <Image src="/team.webp" alt={t('teamImageAlt')} fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" />
            </div>
            <div>
              <Eyebrow light>{t('trustEyebrow')}</Eyebrow>
              <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">{t('trustTitle')}</h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-400">
                {t('trustText')}
              </p>
              <dl className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
                {ASSURANCES.map((a) => (
                  <div key={a.key}>
                    <dt className="flex items-center gap-3 text-sm font-semibold text-white">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-emerald-300 ring-1 ring-white/10">
                        <Icon d={a.icon} className="h-[18px] w-[18px]" />
                      </span>
                      {t(`assurances.${a.key}.title`)}
                    </dt>
                    <dd className="mt-3 text-sm leading-relaxed text-slate-400">{t(`assurances.${a.key}.desc`)}</dd>
                  </div>
                ))}
              </dl>
              <Link href="/trust" className="mt-10 inline-flex items-center gap-1.5 text-sm font-medium text-white hover:text-emerald-300">
                {t('trustLink')}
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
                <Eyebrow>{t('partnersEyebrow')}</Eyebrow>
                <h2 className="mt-3 text-3xl font-semibold text-brand-navy sm:text-4xl">{t('partnersTitle')}</h2>
              </div>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {PARTNERS.map((p) => (
                <Link key={p.href} href={p.href} className="group rounded-2xl border border-slate-200 p-7 transition hover:border-slate-300 hover:shadow-card-hover">
                  <h3 className="text-lg font-semibold text-brand-navy">{t(`partners.${p.key}.title`)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(`partners.${p.key}.desc`)}</p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-green">
                    {t('learnMore')}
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
              <h2 className="text-2xl font-semibold text-brand-navy sm:text-3xl">{t('ctaTitle')}</h2>
              <p className="mt-2 text-sm text-slate-600">{t('ctaText')}</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/listings" className="inline-flex items-center justify-center rounded-lg bg-brand-green px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-green-dark">
                {t('ctaVehicles')}
              </Link>
              <Link href="/register" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-brand-navy transition hover:bg-slate-100">
                {t('ctaRegister')}
              </Link>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
