import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { isAdminRole, isFieldAgentRole } from '@/lib/auth/roles';
import { PUBLIC_MEDIA_BUCKET, STORAGE_BUCKETS } from '@/lib/storage-buckets';
import { UPLOAD_RULES, isAcceptedUpload } from '@/lib/uploads';
import { z } from 'zod';
import { randomUUID } from 'crypto';

const schema = z.object({
  bucket: z.enum(STORAGE_BUCKETS),
  filename: z.string().min(1),
  contentType: z.string().min(1),
  size: z.number().int().optional(),
});

export async function POST(request: Request) {
  const auth = await authenticateRequest(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'bucket, filename, and contentType required.' }, { status: 400 });
  }

  const { bucket, contentType, size } = parsed.data;

  // Public photos are taken by field agents; customers only send documents.
  if (bucket === PUBLIC_MEDIA_BUCKET && !isAdminRole(auth.user.role) && !isFieldAgentRole(auth.user.role)) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
  }

  if (!isAcceptedUpload(bucket, contentType, size)) {
    return NextResponse.json({ error: UPLOAD_RULES[bucket].refusal }, { status: 400 });
  }

  // The name comes from us, so nothing in the original one reaches storage.
  const storagePath = `${auth.user.id}/${randomUUID()}.${UPLOAD_RULES[bucket].types[contentType]}`;

  const { data, error } = await supabaseAdmin
    .storage
    .from(bucket)
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to generate upload URL.' }, { status: 500 });
  }

  return NextResponse.json({
    signedUrl: data.signedUrl,
    path: storagePath,
    token: data.token,
  });
}
