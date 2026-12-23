import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/auth/server';
import { reportError } from '@/lib/error-reporting';
import { HIRE_PHOTO_LIMIT, HIRE_PHOTO_REFUSED, MAX_HIRE_PHOTOS, isAcceptedHirePhoto } from '@/lib/hire-photos';
import { openForPhotoChanges, photoError } from '@/lib/hire-photos.server';
import { PUBLIC_MEDIA_BUCKET } from '@/lib/storage-buckets';
import { UPLOAD_RULES } from '@/lib/uploads';

const schema = z.object({ contentType: z.string(), size: z.number().int() });

// POST /api/hire/[id]/photos/upload-url — a one-time address to send one photo to
export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
  const access = await openForPhotoChanges(request, (await props.params).id);
  if (!access.ok) return access.response;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return photoError('Invalid request.', 400);
  const { contentType, size } = parsed.data;
  if (!isAcceptedHirePhoto(contentType, size)) return photoError(HIRE_PHOTO_REFUSED, 400);
  if (access.photos.length >= MAX_HIRE_PHOTOS) return photoError(HIRE_PHOTO_LIMIT, 400);

  // The name comes from us, so nothing in the original one reaches storage.
  const path = `${access.user.id}/${randomUUID()}.${UPLOAD_RULES[PUBLIC_MEDIA_BUCKET].types[contentType]}`;
  const { data, error } = await supabaseAdmin.storage.from(PUBLIC_MEDIA_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    reportError(error, { source: 'hire-photos', step: 'upload-url' });
    return photoError('Failed to generate upload URL.', 500);
  }
  return NextResponse.json({ signedUrl: data.signedUrl, path });
}
