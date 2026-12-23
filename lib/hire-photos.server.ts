import { NextResponse } from 'next/server';
import { requireAuth } from './auth/middleware';
import { supabaseAdmin } from './auth/server';
import { isAdminRole } from './auth/roles';
import { reportError } from './error-reporting';
import { isQueryFailure } from './query-result';

type SignedIn = Extract<Awaited<ReturnType<typeof requireAuth>>, { authenticated: true }>['user'];
export interface PhotoRow { id: string; storage_path: string; display_order: number }
type Access =
  | { ok: true; user: SignedIn; listing: { id: string; status: string }; photos: PhotoRow[] }
  | { ok: false; response: NextResponse };

export const photoError = (error: string, status: number) => NextResponse.json({ error }, { status });

/** The listing and its photos, if the caller may change them: its owner, or an admin. */
export async function openForPhotoChanges(request: Request, listingId: string): Promise<Access> {
  const refuse = (error: string, status: number): Access => ({ ok: false, response: photoError(error, status) });

  const auth = await requireAuth(request);
  if (!auth.authenticated) return refuse(auth.error, auth.status);

  const { data: listing, error } = await supabaseAdmin
    .from('hire_listings').select('id, owner_id, status').eq('id', listingId).maybeSingle();
  if (isQueryFailure(error)) {
    reportError(error, { source: 'hire-photos' });
    return refuse('Failed to load.', 500);
  }

  const admin = isAdminRole(auth.user.role);
  if (!listing || (listing.owner_id !== auth.user.id && !admin)) return refuse('Listing not found.', 404);
  // Same rule as editing the listing itself, except that staff may fix a suspended one.
  if (listing.status === 'withdrawn' || (listing.status === 'suspended' && !admin)) return refuse('Cannot edit in current status', 400);

  const { data: photos, error: photosError } = await supabaseAdmin
    .from('hire_listing_media').select('id, storage_path, display_order')
    .eq('hire_listing_id', listingId).eq('asset_type', 'photo').order('display_order', { ascending: true });
  if (photosError) {
    reportError(photosError, { source: 'hire-photos' });
    return refuse('Failed to load.', 500);
  }

  return { ok: true, user: auth.user, listing, photos: (photos ?? []) as PhotoRow[] };
}

export async function logPhotoChange(user: SignedIn, listingId: string, action: 'hire_photo_added' | 'hire_photo_removed' | 'hire_photo_cover_set', photoId: string) {
  const { error } = await supabaseAdmin.from('audit_logs').insert({
    actor_id: user.id,
    actor_email: user.email,
    actor_role: user.role,
    action,
    entity_type: 'hire_listing',
    entity_id: listingId,
    meta: { photo_id: photoId },
  });
  if (error) reportError(error, { source: 'hire-photos', action });
}
