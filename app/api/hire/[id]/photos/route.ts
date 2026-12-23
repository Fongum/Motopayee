import { NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/auth/server';
import { reportError } from '@/lib/error-reporting';
import { HIRE_PHOTO_LIMIT, HIRE_PHOTO_REFUSED, MAX_HIRE_PHOTOS, isAcceptedHirePhoto } from '@/lib/hire-photos';
import { logPhotoChange, openForPhotoChanges, photoError } from '@/lib/hire-photos.server';
import { checkUploadedFile } from '@/lib/private-files.server';
import { PUBLIC_MEDIA_BUCKET } from '@/lib/storage-buckets';

const schema = z.object({ storage_path: z.string().min(1) });

// POST /api/hire/[id]/photos — attach a photo that has just been uploaded
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const access = await openForPhotoChanges(request, (await props.params).id);
  if (!access.ok) return access.response;
  const { user, listing, photos } = access;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return photoError('Invalid request.', 400);
  if (photos.length >= MAX_HIRE_PHOTOS) return photoError(HIRE_PHOTO_LIMIT, 400);

  const path = parsed.data.storage_path;
  const file = await checkUploadedFile(PUBLIC_MEDIA_BUCKET, path, user.id);
  if (!file.ok) return photoError(file.error, file.status);
  if (!isAcceptedHirePhoto(file.contentType, file.size)) return photoError(HIRE_PHOTO_REFUSED, 400);

  // One file, one record: otherwise removing a photo here would empty it elsewhere.
  const { data: used, error: usedError } = await supabaseAdmin
    .from('hire_listing_media').select('id').eq('storage_path', path).limit(1);
  if (usedError) {
    reportError(usedError, { source: 'hire-photos', step: 'reuse-check' });
    return photoError('Failed to save photo.', 500);
  }
  if (used?.length) return photoError('Invalid request.', 400);

  const { data, error } = await supabaseAdmin
    .from('hire_listing_media')
    .insert({
      hire_listing_id: listing.id,
      uploaded_by: user.id,
      asset_type: 'photo',
      bucket: PUBLIC_MEDIA_BUCKET,
      storage_path: path,
      display_order: photos.length ? photos[photos.length - 1].display_order + 1 : 0,
    })
    .select('id')
    .single();
  if (error || !data) {
    reportError(error, { source: 'hire-photos', step: 'insert' });
    return photoError('Failed to save photo.', 500);
  }

  await logPhotoChange(user, listing.id, 'hire_photo_added', data.id);
  return NextResponse.json({ id: data.id }, { status: 201 });
}
