import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/auth/server';
import { reportError } from '@/lib/error-reporting';
import { logPhotoChange, openForPhotoChanges, photoError } from '@/lib/hire-photos.server';
import { PUBLIC_MEDIA_BUCKET } from '@/lib/storage-buckets';

type Props = { params: Promise<{ id: string; photoId: string }> };

// PATCH /api/hire/[id]/photos/[photoId] — make this the main photo
export async function PATCH(request: Request, props: Props) {
  const { id, photoId } = await props.params;
  const access = await openForPhotoChanges(request, id);
  if (!access.ok) return access.response;
  const { photos, user } = access;
  if (!photos.some((photo) => photo.id === photoId)) return photoError('Photo not found.', 404);
  if (photos[0].id === photoId) return NextResponse.json({ ok: true });

  const { error } = await supabaseAdmin
    .from('hire_listing_media').update({ display_order: photos[0].display_order - 1 }).eq('id', photoId).eq('hire_listing_id', id);
  if (error) {
    reportError(error, { source: 'hire-photos', step: 'cover' });
    return photoError('Failed to save photo.', 500);
  }
  await logPhotoChange(user, id, 'hire_photo_cover_set', photoId);
  return NextResponse.json({ ok: true });
}

// DELETE /api/hire/[id]/photos/[photoId]
export async function DELETE(request: Request, props: Props) {
  const { id, photoId } = await props.params;
  const access = await openForPhotoChanges(request, id);
  if (!access.ok) return access.response;
  const { photos, user, listing } = access;
  const photo = photos.find((item) => item.id === photoId);
  if (!photo) return photoError('Photo not found.', 404);
  // Publishing requires a photo, so a published vehicle keeps one.
  if (listing.status === 'published' && photos.length === 1) return photoError('A published vehicle needs at least one photo.', 400);

  const { error } = await supabaseAdmin.from('hire_listing_media').delete().eq('id', photoId).eq('hire_listing_id', id);
  if (error) {
    reportError(error, { source: 'hire-photos', step: 'delete' });
    return photoError('Failed to delete photo.', 500);
  }
  // The photo is already gone from the site; a file left behind is only untidy.
  const { error: fileError } = await supabaseAdmin.storage.from(PUBLIC_MEDIA_BUCKET).remove([photo.storage_path]);
  if (fileError) reportError(fileError, { source: 'hire-photos', step: 'remove-file' });

  await logPhotoChange(user, id, 'hire_photo_removed', photoId);
  return NextResponse.json({ ok: true });
}
