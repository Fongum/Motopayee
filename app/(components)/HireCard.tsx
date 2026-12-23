import { localizePath } from '@/i18n/routing';
import { useLocale, useTranslations } from 'next-intl';
import { formatXAF } from '@/lib/format';
import Link from '@/i18n/Link';
import { SITE_URL } from '@/lib/site';
import type { HireListing } from '@/lib/types';
import WhatsAppShareButton from './WhatsAppShareButton';
import CompareButton from './CompareButton';
import StarRating from './StarRating';
import { HireTrustBadges } from './TrustLabelBadges';

interface Props {
  listing: HireListing;
}

export default function HireCard({ listing }: Props) {
  const t = useTranslations('Shared');
  const locale = useLocale();
  const FUEL_FR: Record<string, string> = {
    petrol: t('petrol'), diesel: t('diesel'), electric: t('electric'), hybrid: t('hybrid'), other: t('other'),
  };
  const HIRE_TYPE_FR: Record<string, string> = {
    self_drive: t('selfdrive'),
    with_driver: t('withDriver'),
    both: t('withOrWithoutDriver'),
  };
  const AVAIL: Record<string, { label: string; cls: string }> = {
    available:    { label: t('available'),   cls: 'bg-green-50 text-green-700 border-green-200' },
    hired_out:    { label: t('rentedOut'),  cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    maintenance:  { label: t('maintenance'),  cls: 'bg-slate-50 text-slate-600 border-slate-200' },
    unavailable:  { label: t('unavailable'), cls: 'bg-red-50 text-red-600 border-red-200' },
  };
  const hasPhoto = listing.media && listing.media.length > 0;
  const avail = AVAIL[listing.availability] ?? AVAIL.unavailable;

  return (
    <article
      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-card-hover"
    >
      {/* Photo */}
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {hasPhoto ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={`/api/files/signed-url?path=${encodeURIComponent(listing.media![0].storage_path)}&bucket=${listing.media![0].bucket}`}
            alt={`${listing.make} ${listing.model}`}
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

        {/* Badges */}
        <div className="absolute top-2 left-2 flex gap-1.5">
          <span className={`text-[11px] font-semibold border px-2 py-0.5 rounded-md ${avail.cls}`}>
            {avail.label}
          </span>
        </div>

        {/* Hire type badge */}
        <div className="absolute bottom-2 left-2">
          <span className="bg-black/60 text-white text-[10px] font-semibold px-2 py-0.5 rounded-md">
            {HIRE_TYPE_FR[listing.hire_type] ?? listing.hire_type}
          </span>
        </div>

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
          <CompareButton item={{ id: listing.id, type: 'hire', label: `${listing.year} ${listing.make} ${listing.model}` }} compact />
          <WhatsAppShareButton
            text={t('forRentOnMotopayeeEnhire', { year: listing.year, make: listing.make, model: listing.model, url: `${SITE_URL}${localizePath(`/hire/${listing.id}`, locale)}` })}
            compact
          />
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="truncate text-[15px] font-semibold leading-snug text-brand-navy">
          <Link href={`/hire/${listing.id}`} className="after:absolute after:inset-0 focus:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-brand-navy">
            {listing.make} {listing.model}
          </Link>
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          {t('seats', { year: listing.year, fueltype: FUEL_FR[listing.fuel_type] ?? listing.fuel_type, part: listing.transmission === 'automatic' ? t('automatic') : t('manual'), seats: listing.seats })}
        </p>

        {(
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {t('zone2', { part: listing.city ? `${listing.city} · ` : '', zone: listing.zone })}
          </p>
        )}

        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-lg font-semibold tracking-tight text-slate-900 tabular">{formatXAF(listing.daily_rate, locale)}<span className="ml-0.5 text-xs font-normal text-slate-500">{t('day')}</span></p>
            {listing.weekly_rate && (
              <p className="text-[11px] text-slate-500">{t('week', { weeklyrate: formatXAF(listing.weekly_rate, locale) })}</p>
            )}
          </div>
        </div>

        <HireTrustBadges listing={listing} />

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {listing.owner?.avg_rating != null && (
            <StarRating rating={listing.owner.avg_rating} count={listing.owner.total_reviews} />
          )}
        </div>
      </div>
    </article>
  );
}
