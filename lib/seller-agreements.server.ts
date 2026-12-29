import { supabaseAdmin } from '@/lib/auth/server';
import type { SellerAgreement } from '@/lib/seller-agreements';

/** The agreement in force: rows are never edited, so the newest one applies. */
export function latestAgreement(listingId: string) {
  return supabaseAdmin
    .from('seller_agreements')
    .select('id, agreed_by_name, signer_capacity, agreed_on, text_allowed, photos_allowed, fee_percent, proof_type, proof_reference, created_at')
    .eq('listing_id', listingId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<SellerAgreement>();
}
