'use client';

import { useApiError } from '@/i18n/useApiError';
import { useLocale, useTranslations } from 'next-intl';
import { formatXAF } from '@/lib/format';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import Navbar from '@/app/(components)/Navbar';
import type { Listing } from '@/lib/types';
import Link from '@/i18n/Link';

export default function NewApplicationPage() {
  const t = useTranslations('AccountForm');
  const apiError = useApiError();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingId = searchParams.get('listing');

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!listingId) {
      setLoading(false);
      return;
    }
    fetch(`/api/listings/${listingId}`)
      .then((r) => r.ok ? r.json() : null)
      .then((d) => {
        setListing(d?.listing ?? null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [listingId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!listingId) return;
    setSubmitting(true);
    setError('');

    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listing_id: listingId }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(apiError(data.error, t('weCouldNotCreateIt')));
      setSubmitting(false);
      return;
    }

    router.push(`/me/applications/${data.application.id}`);
  }

  if (loading) return <div className="p-8 text-center text-gray-500">{t('loading')}</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-12">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">{t('applyForFinancing')}</h1>

        {!listingId ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
            {t('noVehicleSelected')} <Link href="/listings" className="underline">{t('chooseAVehicle')}</Link>
          </div>
        ) : !listing ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
            {t('thisVehicleIsNoLonger')}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <p className="text-sm text-gray-500 mb-1">{t('selectedVehicle')}</p>
              <p className="font-semibold text-gray-900">
                {listing.vehicle ? `${listing.vehicle.year} ${listing.vehicle.make} ${listing.vehicle.model}` : t('vehicle')}
              </p>
              <p className="text-[#1a3a6b] font-bold mt-1">
                {formatXAF(listing.asking_price, locale)}
              </p>
              {!listing.financeable && (
                <div className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  {t('thisVehicleIsNotMarked')}
                </div>
              )}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#3d9e3d] text-white font-semibold py-3 rounded-xl hover:bg-[#2d8a2d] disabled:opacity-50 transition shadow-sm"
            >
              {submitting ? t('creating') : t('createMyApplication')}
            </button>
          </form>
        )}
      </main>
    </>
  );
}
