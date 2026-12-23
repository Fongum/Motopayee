'use client';

import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { formatNumber, formatXAF } from '@/lib/format';
import { useUser } from '@/lib/auth/client';
import Link from '@/i18n/Link';

interface RecommendedListing {
  id: string;
  asking_price: number;
  zone: string;
  price_band: string | null;
  vehicle: { make: string; model: string; year: number; mileage_km: number; fuel_type: string } | null;
  media: { id: string }[];
}

export default function RecommendationCarousel() {
  const t = useTranslations('Carousel');
  const common = useTranslations('Common');
  const locale = useLocale();
  const { user } = useUser();
  const [listings, setListings] = useState<RecommendedListing[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch('/api/recommendations')
      .then((r) => r.json())
      .then((data) => {
        setListings(data.listings ?? []);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [user]);

  if (!user || !loaded || listings.length === 0) return null;

  return (
    <div className="mt-14">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="eyebrow">{t('forYou')}</span>
          <h2 className="text-2xl font-extrabold text-brand-navy mt-1">{t('recommendations')}</h2>
        </div>
        <Link href="/listings" className="text-sm font-semibold text-brand-green flex items-center gap-1 hover:gap-2 transition-all">
          {common('seeAll')}
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 -mx-1 px-1 snap-x snap-mandatory">
        {listings.map((l) => (
          <Link
            key={l.id}
            href={`/listings/${l.id}`}
            className="flex-shrink-0 w-56 snap-start bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-lg transition group"
          >
            <div className="h-32 bg-slate-100 flex items-center justify-center">
              {l.media && l.media.length > 0 ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/files/thumb/${l.media[0].id}`}
                  alt=""
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              ) : (
                <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              )}
            </div>
            <div className="p-3">
              <p className="text-sm font-bold text-slate-900 truncate">
                {l.vehicle ? `${l.vehicle.year} ${l.vehicle.make} ${l.vehicle.model}` : common('vehicle')}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {l.vehicle ? `${formatNumber(l.vehicle.mileage_km, locale)} km` : ''}
              </p>
              <p className="text-sm font-extrabold text-brand-navy mt-2">{formatXAF(l.asking_price, locale)}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
