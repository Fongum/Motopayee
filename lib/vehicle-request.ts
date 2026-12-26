import type { ListingSearchParams } from '@/lib/listing-query';

/**
 * "Find me this vehicle" requests. They are saved as ordinary buyer leads, so
 * they reach the same queue and the same staff alert as a callback request.
 */

/** Shown to staff on the lead, and how the API recognises these requests. */
export const VEHICLE_REQUEST_CAMPAIGN = 'Demande de véhicule';

export const VEHICLE_REQUEST_BUDGETS = [2_000_000, 3_000_000, 5_000_000, 8_000_000, 12_000_000, 20_000_000];

export const VEHICLE_TEXT_MAX = 140;

/** When the buyer wants to buy. Kept here because the public form loads this file. */
export const REQUEST_TIMINGS = ['now', 'month', 'quarter', 'later'] as const;
export type RequestTiming = (typeof REQUEST_TIMINGS)[number];

/** Enough digits to be called back: a Cameroon number has nine. */
export function isCallablePhone(phone: string | null | undefined): boolean {
  const digits = (phone ?? '').replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

export interface VehicleRequest {
  vehicle: string;
  /** Highest price in FCFA, when the buyer gave one. */
  budget?: number;
  financing?: boolean;
  /** Language of the page the request was sent from. */
  locale: string;
}

/** One line for staff, in French like the rest of the lead screens. */
export function describeVehicleRequest({ vehicle, budget, financing, locale }: VehicleRequest): string {
  const wanted = vehicle.replace(/\s+/g, ' ').trim().slice(0, VEHICLE_TEXT_MAX);
  return [
    `Recherche : ${wanted}`,
    budget ? `budget max ${String(budget).replace(/\B(?=(\d{3})+$)/g, ' ')} FCFA` : 'budget non précisé',
    financing && 'souhaite un financement',
    locale === 'en' && 'à contacter en anglais',
  ].filter(Boolean).join(', ');
}

/** What the buyer already told us through the search filters. */
export function requestFromSearch(search: Partial<ListingSearchParams>) {
  const { make, model, minYear, maxYear, maxPrice, financeable } = search;
  const years = minYear && maxYear ? (minYear === maxYear ? `${minYear}` : `${minYear}-${maxYear}`) : minYear ? `${minYear}+` : maxYear ? `≤ ${maxYear}` : '';
  return {
    vehicle: [make, model, years].filter(Boolean).join(' ').slice(0, VEHICLE_TEXT_MAX),
    budget: maxPrice || undefined,
    financing: financeable === true,
  };
}
