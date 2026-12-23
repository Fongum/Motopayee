'use client';

import { statusLabel } from '@/lib/status-label';
import { useApiError } from '@/i18n/useApiError';
import { useLocale, useTranslations } from 'next-intl';
import { formatXAF } from '@/lib/format';
import { useState } from 'react';
import type { Payment } from '@/lib/types';

interface Props {
  applicationId: string;
  applicationStatus: string;
  askingPrice: number;
  buyerPhone?: string | null;
  existingPayments?: Payment[];
}

type PaymentType = 'down_payment' | 'monthly' | 'fee';

const PROVIDER_LABELS: Record<string, string> = {
  mtn_momo: 'MTN MoMo',
  orange_money: 'Orange Money',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  successful: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
};

export default function PaymentRequestForm({
  applicationId,
  applicationStatus,
  askingPrice,
  buyerPhone,
  existingPayments = [],
}: Props) {
  const t = useTranslations('Shared');
  const status = useTranslations('Status');
  const apiError = useApiError();
  const locale = useLocale();
  const [provider, setProvider] = useState<'mtn_momo' | 'orange_money'>('mtn_momo');
  const [phone, setPhone] = useState(buyerPhone ?? '');
  const [amount, setAmount] = useState(askingPrice);
  // Must match the API enum in /api/payments/request, which in turn tracks the
  // payments_payment_type_check constraint (migration 016).
  const [paymentType, setPaymentType] = useState<PaymentType>('down_payment');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [payments, setPayments] = useState<Payment[]>(existingPayments);
  const [checkingId, setCheckingId] = useState<string | null>(null);

  const canRequest = applicationStatus === 'approved';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/payments/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application_id: applicationId,
          provider,
          phone,
          amount,
          payment_type: paymentType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: apiError(data.error, t('theRequestFailed')) });
      } else {
        const reference = data.payment?.meta?.reference as string | undefined;
        setMessage({
          type: 'success',
          text: reference
            ? t('orangeInstructions', { amount: formatXAF(data.payment.amount, locale), reference })
            : t('requestSentReference', { id: data.payment?.id ?? '' }),
        });
        if (data.payment) setPayments(prev => [data.payment, ...prev]);
      }
    } catch {
      setMessage({ type: 'error', text: t('networkError') });
    } finally {
      setLoading(false);
    }
  }

  async function checkStatus(paymentId: string) {
    setCheckingId(paymentId);
    try {
      const res = await fetch(`/api/payments/${paymentId}/status`);
      const data = await res.json();
      if (res.ok) {
        setPayments(prev =>
          prev.map(p => (p.id === paymentId ? { ...p, status: data.status } : p))
        );
      }
    } finally {
      setCheckingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {payments.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-2">
            {t('payments', { payments: payments.length })}
          </h3>
          <div className="space-y-2">
            {payments.map(p => (
              <div
                key={p.id}
                className="flex items-center justify-between text-sm border border-slate-100 rounded-lg px-3 py-2"
              >
                <div>
                  <span className="font-medium text-slate-800">
                    {PROVIDER_LABELS[p.provider] ?? p.provider}
                  </span>
                  <span className="text-slate-500 ml-2">{formatXAF(p.amount, locale)}</span>
                  <span className="text-slate-400 ml-2">
                    · {statusLabel(status, 'paymentType', p.payment_type)}
                  </span>
                  <span className="text-slate-400 ml-2">· {p.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[p.status] ?? 'bg-slate-100 text-slate-600'}`}
                  >
                    {statusLabel(status, 'payment', p.status)}
                  </span>
                  {p.status === 'pending' && (
                    <button
                      onClick={() => checkStatus(p.id)}
                      disabled={checkingId === p.id}
                      className="text-xs text-brand-navy hover:text-brand-green font-medium disabled:opacity-50"
                    >
                      {checkingId === p.id ? '...' : t('check')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {canRequest ? (
        <form onSubmit={handleSubmit} className="space-y-3 border border-slate-200 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-700">
            {t('newPaymentRequest')}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t('operator')}</label>
              <select
                value={provider}
                onChange={e => setProvider(e.target.value as 'mtn_momo' | 'orange_money')}
                className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="mtn_momo">MTN MoMo</option>
                <option value="orange_money">Orange Money</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t('type')}</label>
              <select
                value={paymentType}
                onChange={e => setPaymentType(e.target.value as PaymentType)}
                className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
              >
                <option value="down_payment">{t('downPayment')}</option>
                <option value="monthly">{t('monthlyPayment')}</option>
                <option value="fee">{t('fees')}</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t('phone')}</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="6XXXXXXXX"
                className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">{t('amountXaf')}</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(Number(e.target.value))}
                min={1}
                className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2"
                required
              />
            </div>
          </div>
          {message && (
            <p
              className={`text-sm px-3 py-2 rounded-lg ${
                message.type === 'success'
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {message.text}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-navy text-white text-sm font-semibold py-2.5 rounded-lg hover:bg-brand-navy-dark disabled:opacity-50"
          >
            {loading ? t('sending') : t('sendPaymentRequest')}
          </button>
        </form>
      ) : (
        <p className="text-xs text-slate-400">
          {t('paymentsCanOnlyBeStarted')}
        </p>
      )}
    </div>
  );
}
