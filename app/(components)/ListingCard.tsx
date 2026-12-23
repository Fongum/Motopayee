import { localizePath } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { formatNumber, formatXAF } from '@/lib/format';
import Link from '@/i18n/Link';
import { SITE_URL } from '@/lib/site';
import type { Listing } from '@/lib/types';
import WhatsAppShareButton from './WhatsAppShareButton';
import CompareButton from './CompareButton';
import StarRating from './StarRating';
import { ListingTrustBadges } from './TrustLabelBadges';

interface Props {
  listing: Listing;
}

export default function ListingCard({ listing }: Props) {
  const t = useTranslations('Shared');
  const locale = useLocale();
  const FUEL_FR: Record<string, string> = {
    petrol: t('petrol'), diesel: t('diesel'), electric: t('electric'), hybrid: t('hybrid'), other: t('other'),
  };
  const v = listing.vehicle;
  /*
   * The price band is no longer shown publicly. lib/pricing values every
   * vehicle from one base price — BASE_PRICES holds only DEFAULT — so make and
   * model do not affect the estimate, and the depreciation floor gives every
   * vehicle from 2020 or older the same 3,150,000 XAF. On that basis a 2018
   * vehicle asking 5,000,000 was labelled "Prix élevé" to every buyer.
   *
   * The band is still computed, still stored, still shown to staff, and still
   * feeds financing eligibility. What is withdrawn is the public claim about a
   * seller's price, which the model cannot currently support.
   */
  const hasPhoto = listing.media && listing.media.length > 0;

  return (
    <article
      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-card-hover"
    >
      {/* Photo */}
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {hasPhoto ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={`/api/files/thumb/${listing.media![0].id}`}
            alt={v ? `${v.make} ${v.model}` : t('vehicle')}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-2">
            <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10l2-.001M3 7l2-3h10l2 3M13 6h5l2 4-1 1v5" />
            </svg>
            <span className="text-xs">{t('noPhoto')}</span>
          </div>
        )}

        {/* Overlay badges */}
        <div className="absolute top-2 left-2 flex gap-1.5">
          {listing.financeable && (
            <span className="rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-brand-navy shadow-sm">
              {t('financingAvailable')}
            </span>
          )}
        </div>

        {/* Photo count */}
        {hasPhoto && listing.media!.length > 1 && (
          <div className="absolute bottom-2 right-2 bg-black/50 text-white text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {listing.media!.length}
          </div>
        )}

        {/* Action overlays */}
        <div className="absolute top-2 right-2 z-10 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <CompareButton item={{ id: listing.id, type: 'listing', label: v ? `${v.year} ${v.make} ${v.model}` : t('vehicle') }} compact />
          <WhatsAppShareButton
            text={t('onMotopayeeEnlistings', { part: v ? `${v.year} ${v.make} ${v.model}` : t('vehicle'), url: `${SITE_URL}${localizePath(`/listings/${listing.id}`, locale)}` })}
            compact
          />
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="truncate text-[15px] font-semibold leading-snug text-brand-navy">
          <Link href={`/listings/${listing.id}`} className="after:absolute after:inset-0 focus:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-brand-navy">
            {v ? `${v.make} ${v.model}` : t('vehicle')}
          </Link>
        </h3>

        {v && (
          <p className="mt-1 text-xs text-slate-500 tabular">
            {t('km', { year: v.year, mileagekm: formatNumber(v.mileage_km, locale), part: v.fuel_type ? ` · ${FUEL_FR[v.fuel_type] ?? v.fuel_type}` : '', part2: v.condition_grade ? ` ${t('grade', { conditiongrade: v.condition_grade })}` : '' })}
          </p>
        )}

        {(
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {t('zone2', { part: listing.city ? `${listing.city} · ` : '', zone: listing.zone })}
          </p>
        )}

        <p className="mt-3 text-lg font-semibold tracking-tight text-slate-900 tabular">{formatXAF(listing.asking_price, locale)}</p>

        <ListingTrustBadges listing={listing} />

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {listing.seller?.avg_rating != null && (
            <StarRating rating={listing.seller.avg_rating} count={listing.seller.total_reviews} />
          )}
        </div>
      </div>
    </article>
  );
}
