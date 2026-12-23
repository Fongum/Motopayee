'use client';

import { statusLabel } from '@/lib/status-label';
import { useApiError } from '@/i18n/useApiError';
import { useLocale, useTranslations } from 'next-intl';
import { formatXAF } from '@/lib/format';
import { useState } from 'react';
import { buyerPaymentState } from '@/lib/import-payment-types';
import type { ImportPayment } from '@/lib/types';

type Props = {
  orderId: string;
  orderStatus: string;
  depositAmount: number;
  buyerPhone?: string | null;
  existingPayments?: ImportPayment[];
  /**
   * Which payment this form starts. Defaults to the deposit so the existing
   * call site keeps working unchanged; the purchase balance passes its own.
   */
  paymentType?: 'reservation_deposit' | 'purchase_balance';
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  successful: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-600',
};

export default function ImportPaymentRequestForm({
  orderId,
  orderStatus,
  depositAmount,
  buyerPhone,
  existingPayments = [],
  paymentType = 'reservation_deposit',
}: Props) {
  const t = useTranslations('AccountForm');
  const status = useTranslations('Status');
  const apiError = useApiError();
  const locale = useLocale();
  const [provider, setProvider] = useState<'mtn_momo' | 'orange_money'>('mtn_momo');
  const [phone, setPhone] = useState(buyerPhone ?? '');
  const [payments, setPayments] = useState<ImportPayment[]>(existingPayments);
  const [loading, setLoading] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const paymentState = buyerPaymentState(paymentType, orderStatus, payments);
  const isBalance = paymentType === 'purchase_balance';

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/imports/orders/${orderId}/payments/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, phone, payment_type: paymentType }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage({ type: 'error', text: apiError(data.error, t('weCouldNotRequestThe')) });
      } else {
        const reference = data.payment?.meta?.reference as string | undefined;
        setMessage({
          type: 'success',
          text: reference ? t('orangeInstructions', { amount: formatXAF(data.payment.amount, locale), reference }) : t('paymentRequestSentReference', { id: data.payment?.id ?? '' }),
        });
        if (data.payment) {
          setPayments((current) => [data.payment, ...current]);
        }
      }
    } catch {
      setMessage({ type: 'error', text: t('networkError2') });
    } finally {
      setLoading(false);
    }
  }

  async function checkStatus(paymentId: string) {
    setCheckingId(paymentId);
    try {
      const response = await fetch(`/api/import-payments/${paymentId}/status`);
      const data = await response.json();
      if (response.ok) {
        setPayments((current) => current.map((payment) => (payment.id === paymentId ? data : payment)));
      }
    } finally {
      setCheckingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {payments.length > 0 && (
        <div className="space-y-3">
          {payments.map((payment) => (
            <div
              key={payment.id}
              className="flex flex-col gap-3 rounded-2xl border border-gray-200 px-4 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium text-gray-900">{formatXAF(payment.amount, locale)} · {statusLabel(status, 'provider', payment.provider)}</p>
                <p className="mt-1 text-xs text-gray-500">{statusLabel(status, 'paymentType', payment.payment_type)} · {payment.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_COLORS[payment.status] ?? 'bg-gray-100 text-gray-600'}`}>
                  {statusLabel(status, 'payment', payment.status)}
                </span>
                {payment.status === 'pending' && (
                  <button
                    onClick={() => checkStatus(payment.id)}
                    disabled={checkingId === payment.id}
                    className="text-xs font-medium text-[#1a3a6b] hover:text-[#3d9e3d] disabled:opacity-60"
                  >
                    {checkingId === payment.id ? t('checking') : t('check')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {paymentState === 'payable' ? (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-[2rem] border border-gray-200 bg-white p-5 shadow-sm">
          <div className="rounded-2xl bg-gray-50 px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{isBalance ? t('purchaseBalanceDue') : t('reservationDepositDue')}</p>
            <p className="mt-1 text-2xl font-bold text-[#1a3a6b]">{formatXAF(depositAmount, locale)}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="provider" className="mb-2 block text-sm font-medium text-gray-700">
                {t('provider')}
              </label>
              <select
                id="provider"
                value={provider}
                onChange={(event) => setProvider(event.target.value as 'mtn_momo' | 'orange_money')}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-[#1a3a6b] focus:outline-none"
              >
                <option value="mtn_momo">MTN MoMo</option>
                <option value="orange_money">Orange Money</option>
              </select>
            </div>

            <div>
              <label htmlFor="phone" className="mb-2 block text-sm font-medium text-gray-700">
                {t('phone')}
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:border-[#1a3a6b] focus:outline-none"
              />
            </div>
          </div>

          {message && (
            <div className={`rounded-xl px-4 py-3 text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex rounded-xl bg-[#1a3a6b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#132b50] disabled:opacity-60"
          >
            {loading ? t('sending') : isBalance ? t('payTheBalance') : t('payTheDeposit')}
          </button>
        </form>
      ) : paymentState === 'paid' ? (
        <p className="text-sm text-green-700">
          {isBalance ? t('balanceReceived') : t('depositReceived')}
        </p>
      ) : (
        <p className="text-sm text-gray-500">{t('thisPaymentIsNotAvailable')}</p>
      )}
    </div>
  );
}
