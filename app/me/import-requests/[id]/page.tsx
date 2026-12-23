import { statusLabel } from '@/lib/status-label';
import { formatDate, formatXAF } from '@/lib/format';
import { getLocale, getTranslations } from 'next-intl/server';
import Link from '@/i18n/Link';
import { rowOrNull } from '@/lib/query-result';
import { notFound, redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import type { ImportOffer, ImportOrder, ImportQuote, ImportRequest } from '@/lib/types';
import AcceptQuoteForm from './AcceptQuoteForm';

type RequestWithOffer = ImportRequest & {
  offer?: Pick<ImportOffer, 'id' | 'headline' | 'status'>;
};

export default async function ImportRequestDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const t = await getTranslations('AccountPage');
  const status = await getTranslations('Status');
  const locale = await getLocale();
  const REQUEST_STATUS_LABELS: Record<string, string> = {
    draft: t('draft'),
    submitted: t('submitted2'),
    reviewing: t('underReview2'),
    quoted: t('quoted'),
    accepted: t('accepted'),
    cancelled: t('cancelled'),
    expired: t('expired'),
  };
  const QUOTE_STATUS_LABELS: Record<string, string> = {
    draft: t('draft'),
    sent: t('sent'),
    superseded: t('replaced'),
    expired: t('expired'),
    accepted: t('accepted'),
    rejected: t('declined'),
  };
  const params = await props.params;
  const user = await getCurrentUser();
  if (!user || user.role !== 'buyer') {
    redirect(await localePath('/login'));
  }

  const requestData = rowOrNull(
    await supabaseAdmin
      .from('import_requests')
      .select('*, offer:import_offers(id, headline, status)')
      .eq('id', params.id)
      .eq('buyer_id', user.id)
      .single(),
    'me/import-requests/[id]'
  );

  if (!requestData) {
    notFound();
  }

  const { data: quoteData } = await supabaseAdmin
    .from('import_quotes')
    .select('*')
    .eq('request_id', params.id)
    .order('quote_version', { ascending: false });

  const { data: orderData } = await supabaseAdmin
    .from('import_orders')
    .select('*')
    .eq('request_id', params.id)
    .maybeSingle();

  const request = requestData as RequestWithOffer;
  const quotes = (quoteData ?? []) as ImportQuote[];
  const order = orderData as ImportOrder | null;
  const activeQuote = quotes.find((quote) => quote.status === 'sent' && new Date(quote.expires_at) > new Date()) ?? null;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/me/import-requests" className="text-sm font-medium text-[#1a3a6b] hover:text-[#3d9e3d]">
          {t('backToImportRequests')}
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">
            {request.make} {request.model ?? ''}
          </h1>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {REQUEST_STATUS_LABELS[request.status] ?? request.status}
          </span>
        </div>
        <p className="mt-2 text-sm text-gray-500">
          {t('usImportRequestSentOn', { value: formatDate(request.created_at, locale) })}
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr,0.95fr]">
        <section className="space-y-6">
          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t('yourRequest')}</h2>
            <div className="mt-5 grid gap-4 text-sm md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('budget')}</p>
                <p className="mt-1 font-medium text-gray-900">{formatXAF(request.budget_max_xaf, locale)}</p>
              </div>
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
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('linkedOffer')}</p>
                <p className="mt-1 font-medium text-gray-900">{request.offer?.headline || t('customSearch')}</p>
              </div>
            </div>

            {request.notes && (
              <div className="mt-5 rounded-2xl bg-gray-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('notes')}</p>
                <p className="mt-2 text-sm leading-7 text-gray-700">{request.notes}</p>
              </div>
            )}
          </div>

          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">{t('quoteHistory')}</h2>
              <span className="text-xs font-medium text-gray-400">{t('other7', { quotes: quotes.length })}</span>
            </div>

            {quotes.length === 0 ? (
              <p className="mt-5 text-sm text-gray-500">{t('motopayeeHasNotSentA')}</p>
            ) : (
              <div className="mt-5 space-y-4">
                {quotes.map((quote) => (
                  <div key={quote.id} className="rounded-2xl border border-gray-200 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="text-base font-semibold text-gray-900">{t('quoteV', { quoteversion: quote.quote_version })}</p>
                          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-600">
                            {QUOTE_STATUS_LABELS[quote.status] ?? quote.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-gray-500">{quote.partner_name}</p>
                      </div>
                      <div className="text-sm sm:text-right">
                        <p className="font-semibold text-gray-900">{formatXAF(quote.total_estimated_xaf, locale)}</p>
                        <p className="text-xs text-gray-500">
                          {t('expires', { value: formatDate(quote.expires_at, locale) })}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 text-xs text-gray-500 md:grid-cols-4">
                      <p>{t('vehicle2', { vehicleprice: formatXAF(quote.vehicle_price, locale) })}</p>
                      <p>{t('shipping2', { shippingfee: formatXAF(quote.shipping_fee, locale) })}</p>
                      <p>{t('estimatedCustoms2', { estimatedcustomsfee: formatXAF(quote.estimated_customs_fee, locale) })}</p>
                      <p>{t('deposit2', { reservationdepositamount: formatXAF(quote.reservation_deposit_amount, locale) })}</p>
                    </div>

                    {quote.quote_terms && (
                      <p className="mt-4 text-sm leading-6 text-gray-600">{quote.quote_terms}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          {order ? (
            <div className="rounded-[2rem] border border-green-200 bg-green-50 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-green-900">{t('orderCreated')}</h2>
              <p className="mt-3 text-sm leading-7 text-green-800">
                {t('thisRequestAlreadyHasAn')}
              </p>
              <Link
                href={`/me/import-orders/${order.id}`}
                className="mt-5 inline-flex rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
              >
                {t('viewOrder')}
              </Link>
            </div>
          ) : (
            <>
              {activeQuote ? (
                <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-gray-900">{t('acceptTheLatestQuote')}</h2>
                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {t('acceptThisQuoteToCreate')}
                  </p>
                  <div className="mt-5">
                    <AcceptQuoteForm
                      quoteId={activeQuote.id}
                      reservationDepositAmount={Number(activeQuote.reservation_deposit_amount)}
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
                  <h2 className="text-lg font-semibold text-gray-900">{t('waitingForTheNextStep')}</h2>
                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {t('youCanAcceptAQuote')}
                  </p>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
