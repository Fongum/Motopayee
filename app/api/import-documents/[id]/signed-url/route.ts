import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { canOpenImportDocuments } from '@/lib/document-access';
import { openPrivateFile } from '@/lib/private-files.server';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, props: RouteParams) {
  const params = await props.params;
  const auth = await authenticateRequest(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data: document } = await supabaseAdmin
    .from('import_documents')
    .select('id, order_id, storage_path, bucket, uploader_id')
    .eq('id', params.id)
    .single();

  if (!document) {
    return NextResponse.json({ error: 'Import document not found.' }, { status: 404 });
  }

  const { data: order } = await supabaseAdmin
    .from('import_orders')
    .select('buyer_id')
    .eq('id', document.order_id)
    .maybeSingle();

  return openPrivateFile({
    user: auth.user,
    allowed: canOpenImportDocuments(auth.user, order),
    file: document,
    table: 'import_documents',
    meta: { order_id: document.order_id },
  });
}
