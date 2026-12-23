import { NextResponse } from 'next/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { isStaffRole } from '@/lib/auth/roles';
import { PUBLIC_MEDIA_BUCKET } from '@/lib/storage-buckets';

/**
 * A rental photo. Anyone may see those of a published vehicle; before that,
 * only its owner and staff. Every refusal is a 404, so it reveals nothing.
 */
export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const missing = () => new NextResponse(null, { status: 404 });

  const { data } = await supabaseAdmin
    .from('hire_listing_media')
    .select('storage_path, bucket, listing:hire_listings!hire_listing_id(status, owner_id)')
    .eq('id', id)
    .maybeSingle();
  const photo = data as unknown as { storage_path: string; bucket: string; listing: { status: string; owner_id: string } | null } | null;
  // The column is free text: never sign another bucket from a public address.
  if (!photo?.listing || photo.bucket !== PUBLIC_MEDIA_BUCKET) return missing();

  const isPublic = photo.listing.status === 'published';
  if (!isPublic) {
    const user = await getCurrentUser().catch(() => null);
    if (!user || (user.id !== photo.listing.owner_id && !isStaffRole(user.role))) return missing();
  }

  const { data: signed } = await supabaseAdmin.storage.from(photo.bucket).createSignedUrl(photo.storage_path, 3600);
  if (!signed?.signedUrl) return missing();
  return NextResponse.redirect(signed.signedUrl, {
    status: 302,
    headers: { 'Cache-Control': isPublic ? 'public, max-age=3000' : 'private, no-store' },
  });
}
