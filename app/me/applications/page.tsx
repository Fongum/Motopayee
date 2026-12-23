import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate, formatXAF } from '@/lib/format';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import Link from '@/i18n/Link';
import type { FinancingApplication } from '@/lib/types';

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  submitted: 'bg-blue-100 text-blue-700',
  docs_pending: 'bg-yellow-100 text-yellow-700',
  docs_received: 'bg-blue-100 text-blue-700',
  under_review: 'bg-purple-100 text-purple-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  disbursed: 'bg-green-100 text-green-800',
  withdrawn: 'bg-gray-100 text-gray-500',
};

export default async function ApplicationsPage() {
  const t = await getTranslations('AccountPage');
  const locale = await getLocale();
  const STATUS_LABELS: Record<string, string> = {
    draft: t('draft'),
    submitted: t('submitted'),
    docs_pending: t('documentsNeeded'),
    docs_received: t('documentsReceived'),
    under_review: t('underReview'),
    approved: t('approved'),
    rejected: t('declined'),
    disbursed: t('financed'),
    withdrawn: t('cancelled'),
  };
  const user = await getCurrentUser();
  if (!user || user.role !== 'buyer') redirect(await localePath('/login'));

  const { data: apps } = await supabaseAdmin
    .from('financing_applications')
    .select('*, listing:listings(id, asking_price, zone, vehicle:vehicles(make, model, year))')
    .eq('buyer_id', user.id)
    .order('created_at', { ascending: false });

  const applications = (apps ?? []) as unknown as FinancingApplication[];
  const applicationIds = applications.map((app) => app.id);
  const { data: offerRows } = applicationIds.length > 0
    ? await supabaseAdmin
      .from('mfi_application_offers')
      .select('application_id, status')
      .in('application_id', applicationIds)
      .in('status', ['submitted', 'shortlisted', 'accepted'])
    : { data: [] };
  const offerCounts = new Map<string, { total: number; accepted: boolean }>();
  ((offerRows ?? []) as Array<{ application_id: string; status: string }>).forEach((offer) => {
    const current = offerCounts.get(offer.application_id) ?? { total: 0, accepted: false };
    current.total += 1;
    current.accepted = current.accepted || offer.status === 'accepted';
    offerCounts.set(offer.application_id, current);
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('myFinancingApplications')}</h1>
          <p className="text-gray-500 text-sm mt-1">{t('other', { applications: applications.length })}</p>
        </div>
        <Link
          href="/listings"
          className="bg-[#3d9e3d] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#2d8a2d] transition shadow-sm"
        >
          {t('findAVehicle')}
        </Link>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
          <p className="text-gray-500 mb-4">{t('youHaveNoFinancingApplications')}</p>
          <Link href="/listings" className="text-[#1a3a6b] hover:text-[#3d9e3d] font-medium text-sm">
            {t('browseVehiclesEligibleForFinancing')}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const listing = app.listing as { id: string; asking_price: number; zone: string; vehicle?: { make: string; model: string; year: number } } | undefined;
            const vehicle = listing?.vehicle;
            const offers = offerCounts.get(app.id);
            return (
              <Link
                key={app.id}
                href={`/me/applications/${app.id}`}
                className="block bg-white border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-sm transition"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : t('vehicle')}
                    </p>
                    {listing && (
                      <p className="text-sm text-gray-500 mt-0.5">
                        {formatXAF(listing.asking_price, locale)}
                        {' '}{t('zone', { zone: listing.zone })}
                      </p>
                    )}
                    {offers && (
                      <p className="text-xs text-[#1a3a6b] mt-1">
                        {offers.accepted ? t('mfiOfferChosen') : t('other2', { total: offers.total })}
                      </p>
                    )}
                    {app.status === 'disbursed' && app.disbursed_at && (
                      <p className="text-xs text-green-700 mt-1">
                        {t('financedOn', { value: formatDate(app.disbursed_at, locale) })}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {t('createdOn', { value: formatDate(app.created_at, locale) })}
                    </p>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full whitespace-nowrap ${STATUS_COLORS[app.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {STATUS_LABELS[app.status] ?? app.status}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
