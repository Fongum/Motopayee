import { NextResponse } from 'next/server';
import { supabaseAdmin } from './auth/server';
import { reportError } from './error-reporting';
import type { StorageBucket } from './storage-buckets';
import { isPrivateBucket } from './storage-buckets';
import { UPLOAD_RULES, isAcceptedUpload, isOwnUploadPath } from './uploads';

const LINK_SECONDS = 60;

export type UploadCheck =
  | { ok: true; contentType: string; size: number }
  | { ok: false; status: number; error: string };

/**
 * Checks a file the browser says it has sent, before it is attached to a
 * record. Size and type come from storage, not from the browser.
 */
export async function checkUploadedFile(bucket: StorageBucket, path: string, userId: string): Promise<UploadCheck> {
  if (!isOwnUploadPath(path, userId)) {
    return { ok: false, status: 400, error: 'Invalid document metadata.' };
  }

  const { data, error } = await supabaseAdmin.storage.from(bucket).info(path);
  if (error || !data) {
    reportError('Uploaded file could not be checked.', { source: 'private-files', bucket, cause: error });
    return { ok: false, status: 400, error: 'Invalid document metadata.' };
  }

  const contentType = data.contentType ?? '';
  const size = data.size ?? 0;
  if (!isAcceptedUpload(bucket, contentType, size)) {
    return { ok: false, status: 400, error: UPLOAD_RULES[bucket].refusal };
  }
  return { ok: true, contentType, size };
}

interface OpenRequest {
  user: { id: string; email: string; role: string };
  allowed: boolean;
  file: { id: string; storage_path: string; bucket: string; uploader_id: string };
  /** The table the file's record is in. */
  table: 'documents' | 'import_documents';
  meta: Record<string, string>;
}

/**
 * Sends the reader to a short-lived link for one private file, and records who
 * opened it. If that cannot be recorded, the file is not opened.
 */
export async function openPrivateFile({ user, allowed, file, table, meta }: OpenRequest): Promise<NextResponse> {
  // Records saved before paths were checked could point at someone else's file.
  const intact = isPrivateBucket(file.bucket) && isOwnUploadPath(file.storage_path, file.uploader_id);
  const granted = allowed && intact;

  const { error: logError } = await supabaseAdmin.from('audit_logs').insert({
    actor_id: user.id,
    actor_email: user.email,
    actor_role: user.role,
    action: granted ? 'document_opened' : 'document_access_refused',
    entity_type: table,
    entity_id: file.id,
    meta: intact ? meta : { ...meta, reason: 'path_mismatch' },
  });

  if (!granted) {
    if (!intact) reportError('Document record points outside its uploader folder.', { source: 'private-files', table, id: file.id });
    return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
  }

  if (logError) {
    reportError('Document not opened: the access log could not be written.', { source: 'private-files', cause: logError });
    return NextResponse.json({ error: 'Failed to load.' }, { status: 500 });
  }

  const { data, error } = await supabaseAdmin.storage.from(file.bucket).createSignedUrl(file.storage_path, LINK_SECONDS);
  if (error || !data) {
    reportError('Failed to generate signed URL.', { source: 'private-files', cause: error });
    return NextResponse.json({ error: 'Failed to generate signed URL.' }, { status: 500 });
  }

  return NextResponse.redirect(data.signedUrl, { headers: { 'Cache-Control': 'private, no-store' } });
}
