import type { Metadata } from 'next';
import { languageAlternates } from '@/i18n/server';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatNumber, formatXAF } from '@/lib/format';
import Link from '@/i18n/Link';
import { rowOrNull } from '@/lib/query-result';
import { IMPORT_OFFER_PUBLIC_COLUMNS } from '@/lib/import-offer-public';
import { notFound } from 'next/navigation';
import Navbar from '@/app/(components)/Navbar';
import Footer from '@/app/(components)/Footer';
import { supabaseAdmin } from '@/lib/auth/server';
import type { ImportOffer } from '@/lib/types';

function getMedia(offer: ImportOffer) {
  const media = Array.isArray(offer.media_json) ? offer.media_json : [];
  const urls = media
    .map((item) => (item as { url?: string }).url)
    .filter((item): item is string => Boolean(item));

  if (offer.cover_image_url && !urls.includes(offer.cover_image_url)) {
    urls.unshift(offer.cover_image_url);
  }

  return urls;
}

async function getOffer(id: string): Promise<ImportOffer | null> {
  const data = rowOrNull(
    await supabaseAdmin
      .from('import_offers')
      .select(IMPORT_OFFER_PUBLIC_COLUMNS)
      .eq('id', id)
      .eq('status', 'active')
      .single(),
    'imports/offers/[id]'
  );
  return data as ImportOffer | null;
}

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await props.params;
  const offer = await getOffer(id);
  if (!offer) return {};
  return {
    title: `${offer.year} ${offer.make} ${offer.model}`,
    alternates: await languageAlternates(`/imports/offers/${id}`),
  };
}

export default async function ImportOfferDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const t = await getTranslations('ImportsPage');
  const locale = await getLocale();
  // Partner data can hold values outside our own list; show those as they are.
  const known = (value: string | null) => (value && t.has(`enum_${value}` as 'enum_petrol') ? t(`enum_${value}` as 'enum_petrol') : value);
  const params = await props.params;
  const offer = await getOffer(params.id);
  if (!offer) notFound();
  const media = getMedia(offer);
  const requestHref = `/imports/request?offer_id=${offer.id}&make=${encodeURIComponent(offer.make)}&model=${encodeURIComponent(offer.model)}&year_min=${offer.year}&year_max=${offer.year}&budget_max_xaf=${Math.round(Number(offer.total_estimated_xaf))}`;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
          <Link href="/imports" className="inline-flex text-sm font-medium text-brand-navy hover:text-brand-green transition-colors">
            {t('backToImportOffers')}
          </Link>

          <section className="grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div
                className="h-[28rem] bg-slate-100"
                style={media[0] ? { backgroundImage: `url(${media[0]})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
              />
              {media.length > 1 && (
                <div className="grid grid-cols-3 gap-3 p-4">
                  {media.slice(1, 4).map((url) => (
                    <div
                      key={url}
                      className="h-24 rounded-xl bg-slate-100"
                      style={{ backgroundImage: `url(${url})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
                    />
                  ))}
                </div>
              )}
            </div>

            <aside className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
                  {offer.source_country} {known(offer.source_type)}
                </span>
                <h1 className="mt-4 text-3xl font-bold text-brand-navy">{offer.headline}</h1>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {offer.condition_summary || t('offerSourcedByMotopayeeWith')}
                </p>

                <div className="mt-6 rounded-xl bg-slate-50 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t('estimatedTotalOnDelivery')}</p>
                  <p className="mt-1 text-3xl font-bold text-brand-navy">{formatXAF(offer.total_estimated_xaf, locale)}</p>
                  <p className="mt-2 text-xs text-slate-500">{t('includesEstimatedShippingAndThe')}</p>
                </div>

                <div className="mt-6 grid gap-4 text-sm text-slate-600 sm:grid-cols-2">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-400">{t('vehicle')}</p>
                    <p className="mt-1 font-medium text-slate-900">{offer.year} {offer.make} {offer.model}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-400">{t('mileage')}</p>
                    <p className="mt-1 font-medium text-slate-900">
                      {offer.mileage_km ? `${formatNumber(offer.mileage_km, locale)} km` : t('notGiven')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-400">{t('fuelGearbox')}</p>
                    <p className="mt-1 font-medium text-slate-900">
                      {[known(offer.fuel_type), known(offer.transmission)].filter(Boolean).join(' / ') || t('notGiven')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-400">{t('titleStatus')}</p>
                    <p className="mt-1 font-medium text-slate-900">{offer.title_status || t('notGiven')}</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={requestHref}
                    className="rounded-lg bg-brand-green px-5 py-3 text-sm font-semibold text-white hover:bg-brand-green-dark"
                  >
                    {t('requestThisVehicle')}
                  </Link>
                  <Link
                    href="/imports/request"
                    className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {t('requestAnotherModel')}
                  </Link>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">{t('costBreakdown')}</h2>
                <div className="mt-4 space-y-3 text-sm text-slate-600">
                  {[
                    [t('vehiclePrice'), offer.vehicle_price],
                    [t('auctionFee'), offer.auction_fee],
                    [t('inlandTransportUsa'), offer.inland_transport_fee],
                    [t('shipping'), offer.shipping_fee],
                    [t('insurance'), offer.insurance_fee],
                    [t('paperwork'), offer.documentation_fee],
                    [t('motopayeeFee'), offer.motopayee_fee],
                    [t('estimatedCustoms'), offer.estimated_customs_fee],
                    [t('estimatedPortFees'), offer.estimated_port_fee],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between">
                      <span>{label}</span>
                      <span className="font-medium text-slate-900">{formatXAF(value as number, locale)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {offer.damage_summary && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-amber-900">{t('damageSummary')}</h2>
                  <p className="mt-3 text-sm leading-7 text-amber-800">{offer.damage_summary}</p>
                </div>
              )}
            </aside>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
