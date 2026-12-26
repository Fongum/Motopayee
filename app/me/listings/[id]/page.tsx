import { statusLabel } from '@/lib/status-label';
import { useTranslations } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatXAF } from '@/lib/format';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { rowOrNull } from '@/lib/query-result';
import { redirect, notFound } from 'next/navigation';
import { localePath } from '@/i18n/server';
import Link from '@/i18n/Link';
import type { Listing } from '@/lib/types';

export default async function SellerListingDetailPage(props: { params: Promise<{ id: string }> }) {
  const t = await getTranslations('AccountPage');
  const status = await getTranslations('Status');
  const locale = await getLocale();
  const NEXT_STEPS: Record<string, string> = {
    draft: t('submitYourOwnershipDocumentsTo'),
    ownership_submitted: t('ourTeamIsCheckingYour'),
    ownership_verified: t('aFieldAgentWillPhotograph'),
    media_done: t('anInspectorWillAssessThe'),
    inspection_scheduled: t('theInspectionIsScheduled'),
    inspected: t('theTeamIsReviewingThe'),
    pricing_review: t('theTeamIsGettingYour'),
    published: t('yourListingIsVisibleTo'),
    sold: t('congratulationsYourVehicleIsSold'),
    withdrawn: t('thisListingHasBeenWithdrawn'),
  };
  const params = await props.params;
  const user = await getCurrentUser();
  if (!user || !['seller_individual', 'seller_dealer'].includes(user.role)) redirect(await localePath('/login'));

  // The previous select embedded `documents(*)`. documents is polymorphic with
  // no foreign key here, so PostgREST rejected it with PGRST200 and the error
  // branch below 404'd this page for every seller. Nothing on the page renders
  // documents, so the embed was dead weight as well as fatal.
  const data = rowOrNull(
    await supabaseAdmin
      .from('listings')
      .select('*, vehicle:vehicles(*)')
      .eq('id', params.id)
      .eq('seller_id', user.id)
      .single(),
    'me/listings/[id]'
  );
  if (!data) notFound();

  const listing = data as unknown as Listing;
  const hasRealEstimate = listing.mve_basis === 'model' || listing.mve_basis === 'make';
  const v = listing.vehicle;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Link href="/me/listings" className="text-sm text-[#1a3a6b] hover:text-[#3d9e3d]">{t('myListings2')}</Link>
          <h1 className="text-2xl font-bold text-gray-900">
            {v ? `${v.year} ${v.make} ${v.model}` : t('listing')}
          </h1>
        </div>
        {listing.status === 'published' && (
          <Link
            href={`/me/listings/${params.id}/analytics`}
            className="flex items-center gap-1.5 text-sm font-medium text-[#1a3a6b] border border-[#1a3a6b]/30 px-3 py-1.5 rounded-lg hover:bg-[#1a3a6b]/5 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            {t('statistics')}
          </Link>
        )}
      </div>

      {/* Status card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-500">{t('status')}</span>
          <span className="bg-blue-100 text-blue-700 text-sm font-medium px-3 py-1 rounded-full">
            {statusLabel(status, 'listing', listing.status)}
          </span>
        </div>
        {NEXT_STEPS[listing.status] && (
          <p className="text-sm text-gray-600 bg-blue-50 rounded-lg p-3 border border-blue-100">
            {NEXT_STEPS[listing.status]}
          </p>
        )}
      </div>

      {/* Pricing. The estimate is shown only when it rests on a real base price
          for the make or model: one resting on the platform default values
          every older car the same, and would tell most sellers they are
          overpriced on no evidence. */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="font-semibold text-gray-900 mb-4">{t('price')}</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">{t('askingPrice')}</p>
            <p className="font-semibold text-gray-900 text-lg">
              {formatXAF(listing.asking_price, locale)}
            </p>
          </div>
          {hasRealEstimate && listing.suggested_price && (
            <div>
              <p className="text-gray-500">{t('suggestedPrice')}</p>
              <p className="font-semibold text-gray-900 text-lg">
                {formatXAF(listing.suggested_price, locale)}
              </p>
            </div>
          )}
          {hasRealEstimate && listing.mve_low && listing.mve_high && (
            <div className="col-span-2">
              <p className="text-gray-500">{t('estimatedRange')}</p>
              <p className="text-gray-700">
                {formatXAF(listing.mve_low, locale)}
                {' – '}
                {formatXAF(listing.mve_high, locale)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Documents */}
      {listing.status === 'draft' && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h2 className="font-semibold text-gray-900 mb-4">{t('ownershipDocuments')}</h2>
          <p className="text-sm text-gray-500 mb-4">
            {t('uploadTheVehiclesOwnershipTitle')}
          </p>
          <OwnershipUploadForm listingId={listing.id} />
        </div>
      )}
    </div>
  );
}

function OwnershipUploadForm({ listingId }: { listingId: string }) {
  const t = useTranslations('AccountPage');
  return (
    <form
      action={`/api/seller/listings/${listingId}/submit`}
      method="POST"
      className="space-y-4"
    >
      <p className="text-sm text-gray-500">
        {t('useTheWebPortalTo')}
      </p>
      <button
        type="submit"
        className="bg-[#3d9e3d] text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:bg-[#2d8a2d] transition shadow-sm"
      >
        {t('submitForChecking')}
      </button>
    </form>
  );
}
