import { statusLabel } from '@/lib/status-label';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatDate, formatXAF } from '@/lib/format';
import Link from '@/i18n/Link';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import type { ImportOrder, ImportQuote, ImportRequest } from '@/lib/types';

export default async function MyImportRequestsPage(
  props: {
    searchParams: Promise<{ submitted?: string }>;
  }
) {
  const t = await getTranslations('AccountPage');
  const status = await getTranslations('Status');
  const locale = await getLocale();
  const STATUS_LABELS: Record<string, string> = {
    draft: t('draft'),
    submitted: t('submitted2'),
    reviewing: t('underReview2'),
    quoted: t('quoted'),
    accepted: t('accepted'),
    cancelled: t('cancelled'),
    expired: t('expired'),
  };
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (!user || user.role !== 'buyer') {
    redirect(await localePath('/login'));
  }

  const { data: requestData } = await supabaseAdmin
    .from('import_requests')
    .select('*')
    .eq('buyer_id', user.id)
    .order('created_at', { ascending: false });

  const requests = (requestData ?? []) as ImportRequest[];
  const requestIds = requests.map((item) => item.id);

  const latestQuotesByRequest = new Map<string, ImportQuote>();
  const ordersByRequest = new Map<string, ImportOrder>();
  if (requestIds.length > 0) {
    const { data: quoteData } = await supabaseAdmin
      .from('import_quotes')
      .select('*')
      .in('request_id', requestIds)
      .order('created_at', { ascending: false });

    for (const quote of (quoteData ?? []) as ImportQuote[]) {
      if (!latestQuotesByRequest.has(quote.request_id)) {
        latestQuotesByRequest.set(quote.request_id, quote);
      }
    }

    const { data: orderData } = await supabaseAdmin
      .from('import_orders')
      .select('*')
      .in('request_id', requestIds);

    for (const order of (orderData ?? []) as ImportOrder[]) {
      ordersByRequest.set(order.request_id, order);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[2rem] bg-white p-6 shadow-sm ring-1 ring-gray-200 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('myImportRequests')}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('followTheRequestsYouSent')}
          </p>
        </div>
        <Link
          href="/imports/request"
          className="inline-flex items-center justify-center rounded-xl bg-[#1a3a6b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#132b50]"
        >
          {t('newRequest')}
        </Link>
      </div>

      {searchParams.submitted === '1' && (
        <div className="rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800">
          {t('yourImportRequestHasBeen')}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <p className="text-lg font-semibold text-gray-900">{t('noImportRequestsYet')}</p>
          <p className="mt-2 text-sm text-gray-500">
            {t('tellUsWhichVehicleYou')}
          </p>
          <Link
            href="/imports/request"
            className="mt-6 inline-flex rounded-xl bg-[#1a3a6b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#132b50]"
          >
            {t('makeARequest')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {requests.map((request) => {
            const latestQuote = latestQuotesByRequest.get(request.id);
            const order = ordersByRequest.get(request.id);
            return (
              <div key={request.id} className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-lg font-semibold text-gray-900">
                        {request.make} {request.model ?? ''}
                      </h2>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {STATUS_LABELS[request.status] ?? request.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-gray-500">
                      {t('usImportRequestCreatedOn', { value: formatDate(request.created_at, locale) })}
                    </p>
                  </div>

                  <div className="text-sm text-gray-600 sm:text-right">
                    <p className="font-semibold text-gray-900">{formatXAF(request.budget_max_xaf, locale)}</p>
                    <p>{t('maximumBudget')}</p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600 md:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('years')}</p>
                    <p className="mt-1 font-medium text-gray-900">
                      {request.year_min ?? t('any')} - {request.year_max ?? t('any')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('preferences')}</p>
                    <p className="mt-1 font-medium text-gray-900">
                      {[
                    request.body_type && statusLabel(status, 'body', request.body_type),
                    request.fuel_type && statusLabel(status, 'fuel', request.fuel_type),
                    request.transmission && statusLabel(status, 'gearbox', request.transmission),
                  ].filter(Boolean).join(' / ') || t('none')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('latestQuote')}</p>
                    {latestQuote ? (
                      <>
                        <p className="mt-1 font-medium text-gray-900">{formatXAF(latestQuote.total_estimated_xaf, locale)}</p>
                        <p className="text-xs text-gray-500">
                          {t('versionExpires', { quoteversion: latestQuote.quote_version, value: formatDate(latestQuote.expires_at, locale) })}
                        </p>
                      </>
                    ) : (
                      <p className="mt-1 font-medium text-gray-900">{t('awaitingReview')}</p>
                    )}
                  </div>
                </div>

                {request.notes && (
                  <p className="mt-4 text-sm leading-6 text-gray-600">{request.notes}</p>
                )}

                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    href={`/me/import-requests/${request.id}`}
                    className="inline-flex rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    {t('viewDetails')}
                  </Link>
                  {order && (
                    <Link
                      href={`/me/import-orders/${order.id}`}
                      className="inline-flex rounded-xl bg-[#1a3a6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132b50]"
                    >
                      {t('viewOrder')}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
