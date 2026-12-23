'use client';

import { useApiError } from '@/i18n/useApiError';
import { useLocale, useTranslations } from 'next-intl';
import { formatXAF } from '@/lib/format';
import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import type { HireListing } from '@/lib/types';
import { bookingTotal } from '@/lib/hire-pricing';

/**
 * Exactly what the form reads. A client component's props are serialised into
 * the page for every visitor, so this must stay a narrow pick: the full row
 * carries plate_number and the owner's latitude/longitude, which the page
 * never displays. The page builds this object field by field — a type alone
 * strips nothing at runtime.
 */
export type BookingFormListing = Pick<
  HireListing,
  'id' | 'hire_type' | 'daily_rate' | 'weekly_rate' | 'monthly_rate' | 'driver_daily_rate' | 'deposit_amount'
>;

export default function BookingForm({ listing }: { listing: BookingFormListing }) {
  const t = useTranslations('HireForm');
  const apiError = useApiError();
  const locale = useLocale();
  const router = useRouter();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [hireType, setHireType] = useState<'self_drive' | 'with_driver'>(
    listing.hire_type === 'with_driver' ? 'with_driver' : 'self_drive'
  );
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Priced by the same module the booking route uses, so the quote below is
  // exactly what gets charged.
  let totalDays = 0;
  if (startDate && endDate) {
    const diff = new Date(endDate).getTime() - new Date(startDate).getTime();
    totalDays = Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }
  const driverRate = hireType === 'with_driver' ? listing.driver_daily_rate : null;
  const quote = bookingTotal(listing, totalDays, driverRate);
  const estimate = quote.total;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`/api/hire/${listing.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_date: startDate,
          end_date: endDate,
          hire_type: hireType,
          renter_notes: notes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(apiError(data.error, t('theBookingFailed')));
        return;
      }

      router.push('/me/hire-bookings');
    } catch {
      setError(t('networkError'));
    } finally {
      setLoading(false);
    }
  }

  const today = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{t('start')}</label>
          <input
            type="date"
            required
            min={today}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{t('end')}</label>
          <input
            type="date"
            required
            min={startDate || today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
          />
        </div>
      </div>

      {(listing.hire_type === 'both') && (
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{t('rentalType')}</label>
          <select
            value={hireType}
            onChange={(e) => setHireType(e.target.value as 'self_drive' | 'with_driver')}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
          >
            <option value="self_drive">{t('selfdrive')}</option>
            <option value="with_driver">{t('withDriver')}</option>
          </select>
        </div>
      )}

      <div>
        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">{t('notesOptional')}</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder={t('pickupTimeSpecificPlace')}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green resize-none"
        />
      </div>

      {/* Estimate */}
      {totalDays > 0 && (
        <div className="bg-slate-50 rounded-lg p-3 space-y-1">
          {quote.lines.map((line) => (
            <div key={line.unit} className="flex justify-between text-sm">
              <span className="text-slate-500">
                {t(`${line.unit}Line`, { quantity: line.quantity, unitPrice: formatXAF(line.unitPrice, locale) })}
              </span>
              <span className="font-medium">{formatXAF(line.amount, locale)}</span>
            </div>
          ))}
          {quote.driver && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">{t('driver', { quantity: quote.driver.quantity })}</span>
              <span className="font-medium">{formatXAF(quote.driver.amount, locale)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold border-t border-slate-200 pt-1 mt-1">
            <span>{t('estimatedTotal')}</span>
            <span className="text-brand-navy">{formatXAF(estimate, locale)}</span>
          </div>
          {/* The deposit is held by the vehicle owner, not by MotoPayee, and is
              not part of this total. It used to sit above the total line among
              the rental charges, so the figures did not add up and a renter
              could reasonably read it as something MotoPayee collects. */}
          {listing.deposit_amount > 0 && (
            <div className="mt-2 border-t border-slate-200 pt-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">{t('depositNotInTotal')}</span>
                <span className="font-medium">{formatXAF(listing.deposit_amount, locale)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {t('paidDirectlyToTheOwner')}
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading || totalDays < 1}
        className="w-full bg-brand-green text-white font-semibold py-3 rounded-lg hover:bg-brand-green-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? t('booking') : t('bookThisVehicle')}
      </button>
    </form>
  );
}
