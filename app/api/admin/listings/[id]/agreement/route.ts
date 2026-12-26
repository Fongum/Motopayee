import { NextResponse } from 'next/server';
import { requireStaff } from '@/lib/auth/middleware';
import { isAdminRole } from '@/lib/auth/roles';
import { supabaseAdmin } from '@/lib/auth/server';
import { reportError } from '@/lib/error-reporting';
import { readFormOrJson, wantsHtml } from '@/lib/form-body';
import { isQueryFailure } from '@/lib/query-result';
import { agreementSchema, standardFeePercent } from '@/lib/seller-agreements';

interface RouteParams { params: Promise<{ id: string }> }

const ROUTE = '/api/admin/listings/[id]/agreement';

export async function POST(request: Request, props: RouteParams) {
  const { id } = await props.params;
  const auth = await requireStaff(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = agreementSchema.safeParse(await readFormOrJson(request));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid agreement.' }, { status: 400 });
  }

  const { data: listing, error: listingError } = await supabaseAdmin
    .from('listings')
    .select('id, status, seller:profiles!seller_id(role)')
    .eq('id', id)
    .single();

  if (isQueryFailure(listingError)) {
    reportError(listingError, { source: 'api', route: ROUTE });
    return NextResponse.json({ error: 'Failed to load.' }, { status: 500 });
  }
  if (!listing) {
    return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
  }
  if (['sold', 'withdrawn'].includes(listing.status)) {
    return NextResponse.json({ error: 'This listing is closed.' }, { status: 409 });
  }

  const seller = listing.seller as unknown as { role: string } | null;
  const standard = standardFeePercent(seller?.role);
  const fee = parsed.data.fee_percent ?? standard;
  if (fee !== standard && !isAdminRole(auth.user.role)) {
    return NextResponse.json({ error: 'Only an admin can agree a different fee.' }, { status: 403 });
  }

  const { data: agreement, error } = await supabaseAdmin
    .from('seller_agreements')
    .insert({ ...parsed.data, fee_percent: fee, listing_id: id, recorded_by: auth.user.id })
    .select('id')
    .single();

  if (error || !agreement) {
    reportError(error, { source: 'api', route: ROUTE });
    return NextResponse.json({ error: 'Failed to save the agreement.' }, { status: 500 });
  }

  await supabaseAdmin.from('audit_logs').insert({
    actor_id: auth.user.id,
    actor_email: auth.user.email,
    actor_role: auth.user.role,
    action: 'seller_agreement_recorded',
    entity_type: 'listings',
    entity_id: id,
    meta: { agreement_id: agreement.id, fee_percent: fee, standard_fee_percent: standard, proof_type: parsed.data.proof_type },
  });

  if (wantsHtml(request)) {
    return NextResponse.redirect(new URL(`/admin/listings/${id}`, request.url), 303);
  }
  return NextResponse.json({ agreement_id: agreement.id }, { status: 201 });
}
