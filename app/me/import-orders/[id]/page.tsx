import { statusLabel } from '@/lib/status-label';
import { getLocale, getTranslations } from 'next-intl/server';
import { formatXAF, formatDate } from '@/lib/format';
import Link from '@/i18n/Link';
import { rowOrNull } from '@/lib/query-result';
import { notFound, redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import type { ImportDocument, ImportOrder, ImportPayment, ImportQuote, ImportRequest, ImportShipment, Profile } from '@/lib/types';
import ImportPaymentRequestForm from './ImportPaymentRequestForm';

const ORDER_STEPS = [
  'deposit_pending',
  'deposit_paid',
  'shipping_booked',
  'in_transit',
  'arrived_cameroon',
  'ready_for_clearing',
  'completed',
];

const ORDER_PROGRESS_INDEX: Record<string, number> = {
  quote_sent: 0,
  deposit_pending: 0,
  deposit_paid: 1,
  purchase_authorized: 1,
  purchased: 1,
  docs_pending: 1,
  shipping_booked: 2,
  in_transit: 3,
  arrived_cameroon: 4,
  ready_for_clearing: 5,
  clearing_in_progress: 5,
  completed: 6,
  cancelled: 0,
  refund_pending: 1,
  refunded: 1,
  disputed: 1,
};

export default async function ImportOrderDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const t = await getTranslations('AccountPage');
  const status = await getTranslations('Status');
  const locale = await getLocale();
  const params = await props.params;
  const user = await getCurrentUser();
  if (!user || user.role !== 'buyer') {
    redirect(await localePath('/login'));
  }

  const orderData = rowOrNull(
    await supabaseAdmin
      .from('import_orders')
      .select('*')
      .eq('id', params.id)
      .eq('buyer_id', user.id)
      .single(),
    'me/import-orders/[id]'
  );

  if (!orderData) {
    notFound();
  }

  const order = orderData as ImportOrder;

  const [{ data: quoteData }, { data: requestData }, { data: paymentData }, { data: profileData }, { data: shipmentData }, { data: documentData }] = await Promise.all([
    supabaseAdmin.from('import_quotes').select('*').eq('id', order.accepted_quote_id).single(),
    supabaseAdmin.from('import_requests').select('*').eq('id', order.request_id).single(),
    supabaseAdmin.from('import_payments').select('*').eq('order_id', order.id).order('created_at', { ascending: false }),
    supabaseAdmin.from('profiles').select('phone').eq('id', user.id).single(),
    supabaseAdmin.from('import_shipments').select('*').eq('order_id', order.id).order('created_at', { ascending: false }),
    supabaseAdmin.from('import_documents').select('*').eq('order_id', order.id).order('created_at', { ascending: false }),
  ]);

  const quote = quoteData as ImportQuote | null;
  const importRequest = requestData as ImportRequest | null;
  const payments = (paymentData ?? []) as ImportPayment[];
  const profile = profileData as Pick<Profile, 'phone'> | null;
  const shipments = (shipmentData ?? []) as ImportShipment[];
  const documents = (documentData ?? []) as ImportDocument[];
  const currentStepIdx = ORDER_PROGRESS_INDEX[order.status] ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/me/import-orders" className="text-sm font-medium text-[#1a3a6b] hover:text-[#3d9e3d]">
          {t('backToImportOrders')}
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">{t('importOrder')}</h1>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {statusLabel(status, 'order', order.status)}
          </span>
        </div>
        <p className="mt-2 text-sm text-gray-500">
          {t('createdOn2', { part: importRequest ? `${importRequest.make} ${importRequest.model ?? ''}` : order.partner_name, value: formatDate(order.created_at, locale) })}
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr,0.95fr]">
        <section className="min-w-0 space-y-6">
          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t('orderProgress')}</h2>
            <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-2">
              {ORDER_STEPS.map((step, idx) => {
                const done = idx < currentStepIdx;
                const current = idx === currentStepIdx;
                return (
                  <div key={step} className="flex items-center gap-2 flex-shrink-0">
                    {idx > 0 && <div className={`h-0.5 w-8 ${done || current ? 'bg-[#3d9e3d]' : 'bg-gray-200'}`} />}
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      done ? 'bg-[#3d9e3d] text-white' :
                      current ? 'bg-[#2d8a2d] text-white ring-2 ring-[#3d9e3d]/30' :
                      'bg-gray-100 text-gray-400'
                    }`}>
                      {done ? '✓' : idx + 1}
                    </div>
                    <span className={`text-xs whitespace-nowrap ${current ? 'font-semibold text-blue-700' : 'text-gray-500'}`}>
                      {statusLabel(status, 'order', step)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t('orderSummary')}</h2>
            <div className="mt-5 grid gap-4 text-sm md:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('partner')}</p>
                <p className="mt-1 font-medium text-gray-900">{order.partner_name}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('customsClearance')}</p>
                <p className="mt-1 font-medium text-gray-900">{statusLabel(status, 'clearing', order.clearing_mode)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('destinationPort')}</p>
                <p className="mt-1 font-medium text-gray-900">{order.destination_port || t('notSet')}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('destinationCity')}</p>
                <p className="mt-1 font-medium text-gray-900">{order.destination_city || t('notSet')}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600 md:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('depositDue')}</p>
                <p className="mt-1 font-medium text-gray-900">{formatXAF(order.reservation_deposit_amount ?? 0, locale)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('estimatedBalance')}</p>
                <p className="mt-1 font-medium text-gray-900">{formatXAF(order.purchase_amount_due ?? 0, locale)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('exchangeRate')}</p>
                <p className="mt-1 font-medium text-gray-900">{order.fx_rate_locked ?? t('notLocked')}</p>
              </div>
            </div>
          </div>

          {quote && (
            <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">{t('acceptedQuote')}</h2>
              <div className="mt-5 space-y-3 text-sm text-gray-600">
                {[
                  [t('vehiclePrice'), quote.vehicle_price],
                  [t('auctionFee'), quote.auction_fee],
                  [t('inlandTransportUsa'), quote.inland_transport_fee],
                  [t('shipping'), quote.shipping_fee],
                  [t('insurance'), quote.insurance_fee],
                  [t('paperwork'), quote.documentation_fee],
                  [t('motopayeeFee'), quote.motopayee_fee],
                  [t('estimatedCustoms'), quote.estimated_customs_fee],
                  [t('estimatedPortFees'), quote.estimated_port_fee],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between">
                    <span>{label}</span>
                    <span className="font-medium text-gray-900">{formatXAF(value as number, locale)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-gray-200 pt-3 text-base font-semibold text-gray-900">
                  <span>{t('estimatedTotal')}</span>
                  <span>{formatXAF(quote.total_estimated_xaf, locale)}</span>
                </div>
              </div>

              {quote.quote_terms && (
                <p className="mt-5 text-sm leading-7 text-gray-600">{quote.quote_terms}</p>
              )}
            </div>
          )}

          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">{t('shipmentTracking')}</h2>
              <span className="text-xs font-medium text-gray-400">{t('other5', { shipments: shipments.length })}</span>
            </div>
            {shipments.length === 0 ? (
              <p className="mt-5 text-sm text-gray-500">{t('motopayeeHasNotAddedA')}</p>
            ) : (
              <div className="mt-5 space-y-4">
                {shipments.map((shipment) => (
                  <div key={shipment.id} className="rounded-2xl border border-gray-200 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-medium text-gray-900">{shipment.carrier_name}</p>
                        <p className="text-xs text-gray-500">
                          {shipment.port_of_loading || t('loadingPortToBeConfirmed')} → {shipment.port_of_discharge || t('dischargePortToBeConfirmed')}
                        </p>
                      </div>
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {statusLabel(status, 'shipment', shipment.status)}
                      </span>
                    </div>
                    <div className="mt-4 grid gap-3 text-xs text-gray-500 md:grid-cols-4">
                      <p>{t('booking')} {shipment.booking_ref || '-'}</p>
                      <p>{t('billOfLading')} {shipment.bill_of_lading_no || '-'}</p>
                      <p>{t('expectedDeparture', { part: shipment.etd ? formatDate(shipment.etd, locale) : '-' })}</p>
                      <p>{t('expectedArrival', { part: shipment.eta ? formatDate(shipment.eta, locale) : '-' })}</p>
                    </div>
                    {shipment.notes && <p className="mt-4 text-sm leading-6 text-gray-600">{shipment.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">{t('documents')}</h2>
              <span className="text-xs font-medium text-gray-400">{t('other6', { documents: documents.length })}</span>
            </div>
            {documents.length === 0 ? (
              <p className="mt-5 text-sm text-gray-500">{t('noImportDocumentsYet')}</p>
            ) : (
              <div className="mt-5 space-y-3">
                {documents.map((document) => (
                  <div key={document.id} className="flex flex-col gap-2 rounded-2xl border border-gray-200 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{document.filename}</p>
                      <p className="text-xs text-gray-500">
                        {statusLabel(status, 'doc', document.doc_type)} · {document.verified ? t('verified') : t('pendingVerification')}
                      </p>
                    </div>
                    {/* Not a Link: prefetching would log the document as opened. */}
                    <a
                      href={`/api/import-documents/${document.id}/signed-url`}
                      className="text-sm font-semibold text-[#1a3a6b] hover:text-[#3d9e3d]"
                    >
                      {t('openDocument')}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          {/* The balance funds the purchase itself. It had no way to be paid:
              the payment route only ever accepted a reservation deposit, so a
              buyer paid the deposit and then could go no further. */}
          {['deposit_paid', 'purchase_authorized'].includes(order.status) &&
            Math.round(Number(order.purchase_amount_due ?? 0)) > 0 && (
            <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900">{t('purchaseBalance')}</h2>
              <p className="mt-2 text-sm leading-6 text-gray-500">
                {t('payTheBalanceSoThe')}
              </p>
              <div className="mt-5">
                <ImportPaymentRequestForm
                  orderId={order.id}
                  orderStatus={order.status}
                  depositAmount={Math.round(Number(order.purchase_amount_due ?? 0))}
                  buyerPhone={profile?.phone}
                  existingPayments={payments}
                  paymentType="purchase_balance"
                />
              </div>
            </div>
          )}

          <div className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">{t('depositPayment')}</h2>
            <p className="mt-2 text-sm leading-6 text-gray-500">
              {t('payTheReservationDepositTo')}
            </p>
            <div className="mt-5">
              <ImportPaymentRequestForm
                orderId={order.id}
                orderStatus={order.status}
                depositAmount={Math.round(Number(order.reservation_deposit_amount ?? 0))}
                buyerPhone={profile?.phone}
                existingPayments={payments}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
