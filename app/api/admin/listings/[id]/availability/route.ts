import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { reportError } from '@/lib/error-reporting';
import { wantsHtml } from '@/lib/form-body';

interface RouteParams { params: Promise<{ id: string }> }

/** Staff checked with the seller that a published vehicle is still for sale. */
export async function POST(request: Request, props: RouteParams) {
  const { id } = await props.params;
  const auth = await requireStaff(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data, error } = await supabaseAdmin
    .from('listings')
    .update({ availability_confirmed_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'published')
    .select('id')
    .maybeSingle();

  if (error) {
    reportError(error, { source: 'api', route: '/api/admin/listings/[id]/availability' });
    return NextResponse.json({ error: 'Failed to update listing.' }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Only a published listing can be confirmed.' }, { status: 409 });
  }

  await supabaseAdmin.from('audit_logs').insert({
    actor_id: auth.user.id,
    actor_email: auth.user.email,
    actor_role: auth.user.role,
    action: 'listing_availability_confirmed',
    entity_type: 'listings',
    entity_id: id,
    meta: {},
  });

  if (wantsHtml(request)) {
    return NextResponse.redirect(new URL(`/admin/listings/${id}`, request.url), 303);
  }
  return NextResponse.json({ confirmed: true });
}
