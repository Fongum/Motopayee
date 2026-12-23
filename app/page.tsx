import Link from '@/i18n/Link';
import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { languageAlternates } from '@/i18n/server';
import Navbar from './(components)/Navbar';
import Footer from './(components)/Footer';
import ListingCarousel from './(components)/ListingCarousel';
import HireCarousel from './(components)/HireCarousel';
import HeroSearch from './(components)/HeroSearch';
import RecommendationCarousel from './(components)/RecommendationCarousel';
import VehicleRequest from './(components)/VehicleRequest';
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

const SERVICES = [
  { href: '/listings', key: 'buy' },
  { href: '/hire', key: 'hire' },
  { href: '/imports', key: 'imports' },
  { href: '/sell', key: 'sell' },
  { href: '/apply', key: 'finance' },
] as const;

// The labels a listing can carry. Only the first comes with every listing.
const LABELS = ['reviewed', 'documentsReviewed', 'inspected', 'verifiedSeller', 'financeable'] as const;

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

const textLink = 'font-semibold text-brand-green underline decoration-brand-green/30 underline-offset-4 hover:decoration-brand-green';

export async function generateMetadata(): Promise<Metadata> {
  return {
    alternates: await languageAlternates('/'),
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const t = await getTranslations('Home');
  const badge = await getTranslations('TrustBadges');
  const [latest, financeable, hireListings] = await Promise.all([
    getLatestListings(14),
    getFinanceableListings(10),
    getHireListings(10),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const toCarousel = (arr: any[]) => arr as Parameters<typeof ListingCarousel>[0]['listings'];
  const forSale = latest.length > 0;

  return (
    <>
      <Navbar />
      <main>

        {/* ─── OPENING ──────────────────────────────────────────────── */}
        <section className="grid bg-white lg:min-h-[34rem] lg:grid-cols-2">
          <div className="flex flex-col justify-center px-4 pb-10 pt-10 sm:px-6 sm:pt-14 lg:py-16 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-12">
            <h1 className="text-[2.5rem] font-semibold leading-[1.05] text-brand-navy sm:text-6xl lg:text-[3.5rem] xl:text-[4rem]">
              {t('heroTitle')}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-700 sm:text-lg">
              {forSale ? t('heroTextStock') : t('heroText')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {forSale && <Link href="/listings" className="btn-primary px-6 py-3.5 text-base">{t('ctaVehicles')}</Link>}
              <a href="#demande" className={`${forSale ? 'btn-secondary' : 'btn-primary'} px-6 py-3.5 text-base`}>{t('ctaRequest')}</a>
              {!forSale && <Link href="/sell" className="btn-secondary px-6 py-3.5 text-base">{t('ctaSell')}</Link>}
            </div>
          </div>
          <div className="relative aspect-[16/10] lg:aspect-auto">
            <Image
              src="/car-hero.webp"
              alt={t('heroImageAlt')}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover object-[72%_center]"
            />
          </div>
        </section>

        {!forSale && <VehicleRequest />}

        {/* ─── VEHICLES ─────────────────────────────────────────────── */}
        {(forSale || hireListings.length > 0) && (
          <section className="bg-slate-50 py-14 sm:py-20">
            <div className="container-page space-y-14">
              {forSale && <HeroSearch makes={MAKES} />}
              {forSale && (
                <ListingCarousel listings={toCarousel(latest)} title={t('latest')} seeAllHref="/listings" accent={BRAND.green} />
              )}
              {hireListings.length > 0 && (
                <HireCarousel listings={hireListings} title={t('availableHire')} seeAllHref="/hire" accent={BRAND.green} />
              )}
              {financeable.length > 0 && (
                <ListingCarousel listings={toCarousel(financeable)} title={t('financeable')} seeAllHref="/listings?financeable=true" accent={BRAND.green} />
              )}
              <RecommendationCarousel />
              {forSale && (
                <div>
                  <h2 className="text-xl font-semibold text-brand-navy">{t('browseByMake')}</h2>
                  <ul className="mt-5 flex flex-wrap gap-2.5">
                    {MAKES.map((make) => (
                      <li key={make}>
                        <Link href={`/listings?make=${make}`} className="btn-secondary font-medium">{make}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ─── SERVICES ─────────────────────────────────────────────── */}
        <section className="container-page py-16 sm:py-24">
          <h2 className="max-w-2xl text-3xl font-semibold text-brand-navy sm:text-4xl">{t('servicesTitle')}</h2>
          <ul className="mt-8 divide-y divide-slate-200 sm:mt-10">
            {SERVICES.map((svc) => (
              <li key={svc.href}>
                <Link href={svc.href} className="group grid gap-1 py-5 sm:grid-cols-12 sm:items-baseline sm:gap-6 sm:py-6">
                  <span className="text-2xl font-semibold tracking-tight text-brand-navy transition-colors group-hover:text-brand-green sm:col-span-4 sm:text-3xl">
                    {t(`services.${svc.key}.title`)}
                  </span>
                  <span className="max-w-xl text-base leading-relaxed text-slate-600 sm:col-span-8">{t(`services.${svc.key}.desc`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ─── WHAT THE LABELS MEAN ─────────────────────────────────── */}
        <section className="bg-slate-50 py-16 sm:py-24">
          <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-semibold text-brand-navy sm:text-4xl">{t('trustTitle')}</h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-slate-700">{t('trustText')}</p>
              <p className="mt-6"><Link href="/trust" className={textLink}>{t('trustLink')}</Link></p>
            </div>
            <dl className="space-y-6 lg:col-span-7">
              {LABELS.map((label) => (
                <div key={label} className="grid gap-1 sm:grid-cols-[13rem_1fr] sm:gap-6">
                  <dt className="font-semibold text-brand-navy">
                    {badge(label)}
                    <span className="block text-sm font-normal text-slate-500">{label === 'reviewed' ? t('labelAlways') : t('labelWhenShown')}</span>
                  </dt>
                  <dd className="text-[15px] leading-relaxed text-slate-700">{badge(`${label}Title`)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ─── HOW IT WORKS ─────────────────────────────────────────── */}
        <section className="container-page py-16 sm:py-24">
          <h2 className="text-3xl font-semibold text-brand-navy sm:text-4xl">{t('howTitle')}</h2>
          <div className="mt-10 grid gap-x-12 gap-y-12 md:grid-cols-3">
            {FLOWS.map((flow) => (
              <div key={flow.key}>
                <h3 className="text-xl font-semibold text-brand-navy">{t(`steps.${flow.key}.title`)}</h3>
                <ol className="mt-4 list-decimal space-y-3 pl-5 text-[15px] leading-relaxed text-slate-700 marker:font-semibold marker:text-brand-green">
                  {STEPS.map((s) => <li key={s}>{t(`steps.${flow.key}.${s}`)}</li>)}
                </ol>
                <p className="mt-5"><Link href={flow.href} className={textLink}>{t(`steps.${flow.key}.cta`)}</Link></p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── SELLERS ──────────────────────────────────────────────── */}
        <section className="bg-brand-green text-white">
          <div className="container-page flex flex-col gap-8 py-14 sm:py-16 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-3xl font-semibold sm:text-4xl">{t('sellTitle')}</h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed">{t('sellText')}</p>
            </div>
            <Link href="/sell" className="btn shrink-0 self-start bg-white px-6 py-3.5 text-base text-brand-navy hover:bg-slate-100 focus-visible:outline-white lg:self-auto">
              {t('publishListing')}
            </Link>
          </div>
        </section>

        {/* ─── PROFESSIONALS ────────────────────────────────────────── */}
        <section className="container-page py-16 sm:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <h2 className="text-3xl font-semibold text-brand-navy sm:text-4xl lg:col-span-5">{t('partnersTitle')}</h2>
            <ul className="space-y-8 lg:col-span-7">
              {PARTNERS.map((p) => (
                <li key={p.href}>
                  <h3 className="text-lg"><Link href={p.href} className={textLink}>{t(`partners.${p.key}.title`)}</Link></h3>
                  <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-slate-700">{t(`partners.${p.key}.desc`)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {forSale && <VehicleRequest title={t('requestTitleStock')} />}

      </main>
      <Footer />
    </>
  );
}
