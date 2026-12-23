import type { Metadata } from 'next';
import { languageAlternates } from '@/i18n/server';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatNumber, formatXAF } from '@/lib/format';
import Link from '@/i18n/Link';
import { IMPORT_OFFER_PUBLIC_COLUMNS } from '@/lib/import-offer-public';
import Navbar from '@/app/(components)/Navbar';
import Footer from '@/app/(components)/Footer';
import { supabaseAdmin } from '@/lib/auth/server';
import type { ImportOffer } from '@/lib/types';

function getOfferImage(offer: ImportOffer) {
  if (offer.cover_image_url) return offer.cover_image_url;
  const media = Array.isArray(offer.media_json) ? offer.media_json : [];
  const first = media[0] as { url?: string } | undefined;
  return first?.url ?? null;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ImportsPage');
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: await languageAlternates('/imports'),
  };
}

export default async function ImportsLandingPage() {
  const t = await getTranslations('ImportsPage');
  const locale = await getLocale();
  const known = (value: string | null) => (value && t.has(`enum_${value}` as 'enum_petrol') ? t(`enum_${value}` as 'enum_petrol') : value);
  const FEATURES = [
    t('reliableSourcingPartnerInThe'),
    t('detailedQuoteBeforeYouBuy'),
    t('shipmentAndDocumentTracking'),
    t('clearCustomsYourselfOrWith'),
  ];
  const { data } = await supabaseAdmin
    .from('import_offers')
    .select(IMPORT_OFFER_PUBLIC_COLUMNS)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(12);

  const offers = (data ?? []) as ImportOffer[];

  return (
    <>
      <Navbar />
      <main className="bg-white">
        <section className="relative overflow-hidden bg-brand-navy-dark py-24 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(61,158,61,0.25),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(245,166,35,0.18),_transparent_30%)]" />
          <div className="relative mx-auto flex max-w-7xl flex-col gap-12 px-4 sm:px-6 lg:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div className="max-w-2xl">
              <span className="inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
                {t('motopayeeAssistedImport')}
              </span>
              <h1 className="mt-5 text-4xl font-bold leading-tight sm:text-5xl">
                {t('findVehiclesAtUsAuctions')}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {t('startWithARequestGet')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/imports/request"
                  className="rounded-lg bg-brand-green px-6 py-3 text-sm font-semibold text-white hover:bg-brand-green-dark"
                >
                  {t('requestAVehicle')}
                </Link>
                <Link
                  href="/me/import-requests"
                  className="rounded-lg border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
                >
                  {t('trackMyRequests')}
                </Link>
              </div>
            </div>

            <div className="w-full max-w-md rounded-xl border border-white/10 bg-white/10 p-6 shadow-panel backdrop-blur">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-300">{t('phase1')}</p>
              <p className="mt-3 text-2xl font-bold">{t('usaToCameroonOnly')}</p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                {FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <span className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-green" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.25em] text-brand-green">{t('selectedOffers')}</span>
                <h2 className="mt-2 text-3xl font-bold text-brand-navy">{t('availableNowFromOurUs')}</h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600">
                  {t('theseAreVehiclesWeCan')}
                </p>
              </div>
              <Link
                href="/imports/request"
                className="inline-flex rounded-lg border border-brand-navy px-5 py-3 text-sm font-semibold text-brand-navy hover:bg-brand-navy hover:text-white"
              >
                {t('needADifferentVehicle')}
              </Link>
            </div>

            {offers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <p className="text-lg font-semibold text-slate-900">{t('noActiveOffersRightNow')}</p>
                <p className="mt-2 text-sm text-slate-500">
                  {t('startWithACustomImport')}
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {offers.map((offer) => {
                  const image = getOfferImage(offer);
                  return (
                    <Link
                      key={offer.id}
                      href={`/imports/offers/${offer.id}`}
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-card-hover"
                    >
                      <div
                        className="h-56 bg-slate-100"
                        style={image ? { backgroundImage: `url(${image})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
                      />
                      <div className="space-y-4 p-6">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-green">{known(offer.source_type)}</p>
                            <h3 className="mt-2 text-xl font-bold text-brand-navy group-hover:text-brand-green">{offer.headline}</h3>
                          </div>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700">
                            {offer.source_country}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm text-slate-600">
                          <div>
                            <p className="text-xs uppercase tracking-wide text-slate-400">{t('vehicle')}</p>
                            <p className="mt-1 font-medium text-slate-900">
                              {offer.year} {offer.make} {offer.model}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-wide text-slate-400">{t('mileage')}</p>
                            <p className="mt-1 font-medium text-slate-900">
                              {offer.mileage_km ? `${formatNumber(offer.mileage_km, locale)} km` : t('notGiven')}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t('estimatedTotalOnDelivery')}</p>
                          <p className="mt-1 text-2xl font-bold text-brand-navy">{formatXAF(offer.total_estimated_xaf, locale)}</p>
                          <p className="mt-1 text-xs text-slate-500">{t('includesShippingTheMotopayeeFee')}</p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
