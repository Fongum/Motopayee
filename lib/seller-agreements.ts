import { z } from 'zod';
import type { ListingStatus } from '@/lib/types';

/** The seller's agreement, and what a listing needs before it is published. */

/** Success fee on the final price, due only when a MotoPayee buyer completes the sale. */
export const PRIVATE_SELLER_FEE_PERCENT = 3;
/** Dealers pay nothing during their free pilot (docs/dealer-pilot-program.md). */
export const PILOT_DEALER_FEE_PERCENT = 0;

export function standardFeePercent(sellerRole: string | null | undefined): number {
  return sellerRole === 'seller_dealer' ? PILOT_DEALER_FEE_PERCENT : PRIVATE_SELLER_FEE_PERCENT;
}

/** Today in Cameroon, which is an hour ahead of the servers. */
export function todayInCameroon(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Douala' }).format(now);
}

/** A ticked HTML checkbox arrives as "on". */
const ticked = (message: string) =>
  z.preprocess((v) => v === true || v === 'on' || v === 'true', z.literal(true, { message }));

export const agreementSchema = z.object({
  agreed_by_name: z.string().trim().min(2).max(120),
  signer_capacity: z.enum(['owner', 'authorised']),
  agreed_on: z.string().date().refine((d) => d <= todayInCameroon(), { message: 'The agreement date is in the future.' }),
  text_allowed: ticked('The seller must allow the description.'),
  photos_allowed: ticked('The seller must allow the photos.'),
  fee_percent: z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().min(0).max(10).multipleOf(0.01).optional()),
  proof_type: z.enum(['whatsapp', 'signed_form']),
  proof_reference: z.string().trim().min(3).max(300),
});

export interface SellerAgreement {
  id: string;
  agreed_by_name: string;
  signer_capacity: 'owner' | 'authorised';
  agreed_on: string;
  text_allowed: boolean;
  photos_allowed: boolean;
  fee_percent: number;
  proof_type: 'whatsapp' | 'signed_form';
  proof_reference: string;
  created_at: string;
}

export type PublishBlocker = 'ownership' | 'agreement' | 'photos';

/** Everything still missing before a listing may be published. */
export function publishBlockers({ ownershipVerifiedAt, agreement, photoCount }: {
  ownershipVerifiedAt: string | null | undefined;
  agreement: Pick<SellerAgreement, 'text_allowed' | 'photos_allowed'> | null | undefined;
  photoCount: number;
}): PublishBlocker[] {
  const missing: PublishBlocker[] = [];
  if (!ownershipVerifiedAt) missing.push('ownership');
  if (!agreement?.text_allowed || !agreement.photos_allowed) missing.push('agreement');
  if (photoCount < 1) missing.push('photos');
  return missing;
}

/** Past ownership_verified in the workflow, so the check may have been skipped. */
const AFTER_VERIFICATION: readonly ListingStatus[] = [
  'media_done', 'inspection_scheduled', 'inspected', 'pricing_review', 'published',
];

/** True when staff should confirm ownership of a listing that moved on without it. */
export function needsLateOwnershipCheck(listing: { status: string; ownership_verified_at: string | null }): boolean {
  return !listing.ownership_verified_at && (AFTER_VERIFICATION as readonly string[]).includes(listing.status);
}

/** A published vehicle is checked with the seller at least this often. */
export const AVAILABILITY_CHECK_DAYS = 7;

export function availabilityCutoff(now = new Date()): string {
  return new Date(now.getTime() - AVAILABILITY_CHECK_DAYS * 86_400_000).toISOString();
}

export function needsAvailabilityCheck(
  listing: { status: string; availability_confirmed_at: string | null },
  now = new Date(),
): boolean {
  if (listing.status !== 'published') return false;
  return !listing.availability_confirmed_at
    || new Date(listing.availability_confirmed_at) < new Date(availabilityCutoff(now));
}
