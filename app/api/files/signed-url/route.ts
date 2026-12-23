import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { canOpenApplicationDocuments, canOpenListingDocuments } from '@/lib/document-access';
import { openPrivateFile } from '@/lib/private-files.server';
import { isQueryFailure } from '@/lib/query-result';
import { reportError } from '@/lib/error-reporting';

// GET /api/files/signed-url?doc=<doc_id> — see lib/document-access for who may.
export async function GET(request: Request) {
  const auth = await authenticateRequest(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const docId = new URL(request.url).searchParams.get('doc');
  if (!docId) {
    return NextResponse.json({ error: 'doc parameter required.' }, { status: 400 });
  }

  const { data: doc, error } = await supabaseAdmin
    .from('documents')
    .select('id, storage_path, bucket, uploader_id, entity_type, entity_id')
    .eq('id', docId)
    .single();

  // A missing row is a 404; anything else is a failure and must not be one.
  if (isQueryFailure(error)) {
    reportError(error, { source: 'api', route: '/api/files/signed-url' });
    return NextResponse.json({ error: 'Failed to load.' }, { status: 500 });
  }
  if (!doc) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  let allowed = doc.uploader_id === auth.user.id;
  if (!allowed && doc.entity_type === 'application') {
    const { data: application } = await supabaseAdmin
      .from('financing_applications').select('verifier_id').eq('id', doc.entity_id).maybeSingle();
    allowed = canOpenApplicationDocuments(auth.user, application);
  } else if (!allowed && doc.entity_type === 'listing') {
    const { data: listing } = await supabaseAdmin
      .from('listings').select('verifier_id, inspector_id, field_agent_id').eq('id', doc.entity_id).maybeSingle();
    allowed = canOpenListingDocuments(auth.user, listing);
  }

  return openPrivateFile({
    user: auth.user,
    allowed,
    file: doc,
    table: 'documents',
    meta: { of_entity_type: doc.entity_type, of_entity_id: doc.entity_id },
  });
}
