import { statusLabel } from '@/lib/status-label';
import { formatDate, formatXAF } from '@/lib/format';
import { getLocale, getTranslations } from 'next-intl/server';
import Link from '@/i18n/Link';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import type { ImportOrder } from '@/lib/types';

export default async function ImportOrdersPage() {
  const t = await getTranslations('AccountPage');
  const status = await getTranslations('Status');
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user || user.role !== 'buyer') {
    redirect(await localePath('/login'));
  }

  const { data } = await supabaseAdmin
    .from('import_orders')
    .select('*')
    .eq('buyer_id', user.id)
    .order('created_at', { ascending: false });

  const orders = (data ?? []) as ImportOrder[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('importOrders')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('ordersCreatedAfterYouAccept')}</p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <p className="text-lg font-semibold text-gray-900">{t('noImportOrdersYet')}</p>
          <p className="mt-2 text-sm text-gray-500">{t('acceptAQuoteFromOne')}</p>
          <Link
            href="/me/import-requests"
            className="mt-6 inline-flex rounded-xl bg-[#1a3a6b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#132b50]"
          >
            {t('viewMyImportRequests')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <div key={order.id} className="rounded-[2rem] border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-lg font-semibold text-gray-900">{order.partner_name}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {t('orderCreatedOn', { value: formatDate(order.created_at, locale) })}
                  </p>
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {statusLabel(status, 'order', order.status)}
                </span>
              </div>

              <div className="mt-5 grid gap-4 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600 md:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('deposit')}</p>
                  <p className="mt-1 font-medium text-gray-900">{formatXAF(order.reservation_deposit_amount ?? 0, locale)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('balance')}</p>
                  <p className="mt-1 font-medium text-gray-900">{formatXAF(order.purchase_amount_due ?? 0, locale)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{t('customsClearance')}</p>
                  <p className="mt-1 font-medium text-gray-900">{statusLabel(status, 'clearing', order.clearing_mode)}</p>
                </div>
              </div>

              <Link
                href={`/me/import-orders/${order.id}`}
                className="mt-4 inline-flex rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                {t('viewOrder')}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
