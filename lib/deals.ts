import { z } from 'zod';
import { todayInCameroon } from '@/lib/seller-agreements';
import { REQUEST_TIMINGS, VEHICLE_TEXT_MAX, type RequestTiming } from '@/lib/vehicle-request';

/** Buyer requests, introductions and sales: rules shared by routes and screens. */


/** For staff, who read these screens in French. */
export const TIMING_LABELS: Record<RequestTiming, string> = {
  now: 'Dès que possible', month: 'Ce mois-ci', quarter: 'Dans les 3 mois', later: 'Plus tard',
};
export const VIEWING_LABELS = { kept: 'Visite faite', no_show: 'Absent', cancelled: 'Annulée' } as const;
export const LOST_LABELS = {
  price: 'Prix', condition: 'État du véhicule', documents: 'Documents', sold_elsewhere: 'Vendu ailleurs',
  bypassed_us: 'Vente faite sans nous', no_answer: 'Ne répond plus', other: 'Autre',
} as const;

const keys = <T extends string>(labels: Record<T, string>) => Object.keys(labels) as [T, ...T[]];
/** An empty form field means "not given". */
const blank = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), schema.optional());

const year = z.coerce.number().int().min(1960).max(new Date().getFullYear() + 1);
const amount = z.coerce.number().int().positive().max(1_000_000_000);
const notInFuture = z.string().date().refine((d) => d <= todayInCameroon(), { message: 'The date is in the future.' });

/** What the public form sends along with the lead. */
export const publicRequestSchema = z.object({
  details: z.string().trim().min(2).max(VEHICLE_TEXT_MAX),
  budget_max_xaf: amount.optional(),
  timing: z.enum(REQUEST_TIMINGS).optional(),
  financing: z.boolean().default(false),
  locale: z.enum(['fr', 'en']).default('fr'),
});

/** What staff complete during the call. */
export const staffRequestSchema = z.object({
  request_id: blank(z.string().uuid()),
  details: z.string().trim().min(2).max(300),
  make: blank(z.string().trim().max(60)),
  model: blank(z.string().trim().max(60)),
  year_min: blank(year),
  year_max: blank(year),
  budget_max_xaf: blank(amount),
  city: blank(z.string().trim().max(80)),
  timing: blank(z.enum(REQUEST_TIMINGS)),
}).refine((r) => !r.year_min || !r.year_max || r.year_min <= r.year_max, { message: 'The years are in the wrong order.' });

/** A datetime-local field has no zone; staff mean the time in Cameroon (UTC+1, no summer time). */
const cameroonTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  .transform((v) => `${v}:00+01:00`)
  .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid date.' });

export function toCameroonInput(iso: string | null): string {
  return iso ? new Date(Date.parse(iso) + 3_600_000).toISOString().slice(0, 16) : '';
}

export const introductionSchema = z.object({ listing_id: z.string().uuid(), viewing_at: blank(cameroonTime) });

export const introductionUpdateSchema = z.object({
  viewing_at: blank(cameroonTime),
  viewing_result: blank(z.enum(keys(VIEWING_LABELS))),
  lost_reason: blank(z.enum(keys(LOST_LABELS))),
  notes: blank(z.string().trim().max(500)),
}).refine((i) => !i.viewing_result || i.viewing_at, { message: 'Give the date of the viewing.' });

export const saleSchema = z.object({
  final_price_xaf: amount,
  sold_on: notInFuture,
  /** An introduction id, or "other" for a buyer who is not ours. Never assumed. */
  buyer: z.union([z.literal('other'), z.string().uuid()]),
});

export const feeSchema = z.object({
  fee_collected_xaf: z.coerce.number().int().min(0).max(1_000_000_000),
  fee_collected_on: blank(notInFuture),
  fee_note: blank(z.string().trim().max(300)),
}).refine((f) => f.fee_collected_xaf === 0 || f.fee_collected_on, { message: 'Give the date the fee was received.' });

export interface BuyerRequest {
  id: string;
  details: string;
  make: string | null;
  model: string | null;
  year_min: number | null;
  year_max: number | null;
  budget_max_xaf: number | null;
  city: string | null;
  timing: RequestTiming | null;
  financing: boolean;
  created_at: string;
}

const plain = (text: string | null | undefined) =>
  (text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

type Car = { asking_price: number | string; city: string | null; vehicle: { make: string; model: string; year: number } | null };

/** Why a car fits a request, or null when it does not. Never stretches the budget or the years. */
export function matchReasons(request: BuyerRequest, car: Car): string[] | null {
  const v = car.vehicle;
  if (!v || !request.make || plain(v.make) !== plain(request.make)) return null;
  const reasons = [v.make];
  if (request.model) {
    if (!plain(v.model).includes(plain(request.model))) return null;
    reasons.push(v.model);
  }
  if ((request.year_min && v.year < request.year_min) || (request.year_max && v.year > request.year_max)) return null;
  if (request.year_min || request.year_max) reasons.push(`année ${v.year}`);
  if (request.budget_max_xaf) {
    if (Number(car.asking_price) > Number(request.budget_max_xaf)) return null;
    reasons.push('dans le budget');
  }
  if (request.city && plain(car.city) === plain(request.city)) reasons.push(`à ${car.city}`);
  return reasons;
}

// ─── Pilot page ──────────────────────────────────────────────────────────────

export const PILOT_CITIES = ['buea', 'douala', 'other', 'unknown'] as const;
export const PILOT_STAGES = [
  'sellers_reached', 'sellers_agreed', 'cars_published', 'buyers', 'buyers_qualified',
  'introductions', 'viewings_kept', 'sales', 'sales_ours', 'fees_due', 'fees_collected',
] as const;
export type PilotStage = (typeof PILOT_STAGES)[number];
type PilotCity = (typeof PILOT_CITIES)[number] | 'total';

export function pilotTable(rows: { city: string; stage: string; total: number | string }[]) {
  const table = Object.fromEntries(
    PILOT_STAGES.map((stage) => [stage, { buea: 0, douala: 0, other: 0, unknown: 0, total: 0 }]),
  ) as Record<PilotStage, Record<PilotCity, number>>;
  for (const { city, stage, total } of rows) {
    const line = table[stage as PilotStage];
    if (!line || !(city in line)) continue;
    line[city as PilotCity] += Number(total);
    line.total += Number(total);
  }
  return table;
}
