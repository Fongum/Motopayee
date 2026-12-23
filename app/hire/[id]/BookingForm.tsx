'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import type { HireListing } from '@/lib/types';
import { bookingTotal } from '@/lib/hire-pricing';

function formatXAF(amount: number): string {
  return new Intl.NumberFormat('fr-CM', { style: 'currency', currency: 'XAF', maximumFractionDigits: 0 }).format(amount);
}

// 'mois' is invariant in French — it does not take a plural s.
const UNIT_LABEL: Record<'month' | 'week' | 'day', { one: string; many: string }> = {
  month: { one: 'mois', many: 'mois' },
  week: { one: 'semaine', many: 'semaines' },
  day: { one: 'jour', many: 'jours' },
};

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
        setError(data.error ?? 'Erreur lors de la réservation');
        return;
      }

      router.push('/me/hire-bookings');
    } catch {
      setError('Erreur réseau');
    } finally {
      setLoading(false);
    }
  }

  const today = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Début</label>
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
          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Fin</label>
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
          <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Mode</label>
          <select
            value={hireType}
            onChange={(e) => setHireType(e.target.value as 'self_drive' | 'with_driver')}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green"
          >
            <option value="self_drive">Sans chauffeur</option>
            <option value="with_driver">Avec chauffeur</option>
          </select>
        </div>
      )}

      <div>
        <label className="block text-[10px] font-semibold text-slate-500 uppercase mb-1">Notes (optionnel)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Heure de prise en charge, lieu spécifique..."
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-brand-green resize-none"
        />
      </div>

      {/* Estimate */}
      {totalDays > 0 && (
        <div className="bg-slate-50 rounded-lg p-3 space-y-1">
          {quote.lines.map((line) => (
            <div key={line.unit} className="flex justify-between text-sm">
              <span className="text-slate-500">
                {line.quantity} {line.quantity > 1 ? UNIT_LABEL[line.unit].many : UNIT_LABEL[line.unit].one} x {formatXAF(line.unitPrice)}
              </span>
              <span className="font-medium">{formatXAF(line.amount)}</span>
            </div>
          ))}
          {quote.driver && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Chauffeur x {quote.driver.quantity}</span>
              <span className="font-medium">{formatXAF(quote.driver.amount)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-bold border-t border-slate-200 pt-1 mt-1">
            <span>Total estimé</span>
            <span className="text-brand-navy">{formatXAF(estimate)}</span>
          </div>
          {/* The deposit is held by the vehicle owner, not by MotoPayee, and is
              not part of this total. It used to sit above the total line among
              the rental charges, so the figures did not add up and a renter
              could reasonably read it as something MotoPayee collects. */}
          {listing.deposit_amount > 0 && (
            <div className="mt-2 border-t border-slate-200 pt-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Caution (hors total)</span>
                <span className="font-medium">{formatXAF(listing.deposit_amount)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Versée directement au propriétaire, qui la conserve et la restitue selon ses conditions. MotoPayee ne la détient pas.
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
        {loading ? 'Réservation en cours...' : 'Réserver ce véhicule'}
      </button>
    </form>
  );
}
