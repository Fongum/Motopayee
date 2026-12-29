import { NextResponse } from 'next/server';
import { reportError } from '@/lib/error-reporting';
import { isQueryFailure } from '@/lib/query-result';
import { needsLateOwnershipCheck, publishBlockers, type PublishBlocker } from '@/lib/seller-agreements';
import { latestAgreement } from '@/lib/seller-agreements.server';
import { requireAdmin } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { notifyListingPublished } from '@/lib/notifications';
import { logFailure } from '@/lib/logger';

interface RouteParams { params: Promise<{ id: string }> }

/**
 * Where a listing may go next.
 *
 * `published` had no entry, and a missing key is an empty list, so every
 * transition out of it was rejected: a vehicle that sold could not be marked
 * sold and stayed in the browse results indefinitely. `sold` and `withdrawn`
 * are both in the table's check constraint and both have labels in the seller
 * portal — they were simply unreachable.
 *
 * `ownership_verified` could not reach `media_done` either, though the field
 * agent's upload route performs exactly that transition when an agent marks
 * photography done. The two definitions of the workflow disagreed; the schema's
 * own ordering, and the field route, put media_done straight after ownership
 * verification.
 */
const VALID_TRANSITIONS: Record<string, string[]> = {
  // Staff enter vehicles for sellers who never sign in to submit them.
  draft: ['ownership_submitted', 'withdrawn'],
  ownership_submitted: ['ownership_verified', 'withdrawn'],
  // Photography and inspection can happen in either order.
  ownership_verified: ['media_done', 'inspection_scheduled', 'withdrawn'],
  inspection_scheduled: ['media_done', 'inspected', 'withdrawn'],
  media_done: ['inspection_scheduled', 'inspected', 'withdrawn'],
  inspected: ['pricing_review', 'published', 'withdrawn'],
  pricing_review: ['published', 'withdrawn'],
  // 'sold' is not here: ../sale records the price and closes the listing together.
  published: ['withdrawn'],
};

const ROUTE = '/api/admin/listings/[id]/publish';

const BLOCKER_TEXT: Record<PublishBlocker, string> = {
  ownership: 'ownership has not been verified',
  agreement: "the seller's agreement is not recorded",
  photos: 'at least one photo is needed',
};

export async function POST(request: Request, props: RouteParams) {
  const params = await props.params;
  const auth = await requireAdmin(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let targetStatus: string = 'published';

  // Support form submission (status in body) or default to publish
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    const body = await request.json().catch(() => ({}));
    if (body.status) targetStatus = body.status;
  } else if (contentType.includes('application/x-www-form-urlencoded')) {
    const text = await request.text();
    const params2 = new URLSearchParams(text);
    const s = params2.get('status');
    if (s) targetStatus = s;
  }

  const { data: listing, error: listingError } = await supabaseAdmin
    .from('listings')
    .select('id, status, seller_id, vehicle_id, ownership_verified_at')
    .eq('id', params.id)
    .single();

  if (isQueryFailure(listingError)) {
    reportError(listingError, { source: 'api', route: ROUTE });
    return NextResponse.json({ error: 'Failed to load.' }, { status: 500 });
  }
  if (!listing) {
    return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
  }

  // An inspection can move a listing past verification. Confirming ownership
  // then records the check without sending the listing back a step.
  const lateCheck = targetStatus === 'ownership_verified' && needsLateOwnershipCheck(listing);

  const allowed = VALID_TRANSITIONS[listing.status] ?? [];
  if (!lateCheck && !allowed.includes(targetStatus)) {
    return NextResponse.json(
      { error: `Cannot transition from ${listing.status} to ${targetStatus}.` },
      { status: 400 }
    );
  }

  // "MotoPayee revu" is shown on every published listing, and
  // docs/trust-verification-policy.md lists "Photos are usable" among that
  // label's minimum requirements. The pipeline did not enforce it: a listing
  // could reach published via inspection_scheduled -> inspected without ever
  // passing media_done, and then carry a review badge with no photographs.
  if (targetStatus === 'published') {
    const [photos, agreement] = await Promise.all([
      supabaseAdmin
        .from('media_assets')
        .select('id', { count: 'exact', head: true })
        .eq('listing_id', params.id)
        .eq('asset_type', 'photo'),
      latestAgreement(params.id),
    ]);

    // Not being able to check is a failure, not a missing agreement.
    const checkError = photos.error ?? agreement.error;
    if (checkError) {
      reportError(checkError, { source: 'api', route: ROUTE });
      return NextResponse.json({ error: 'Failed to load.' }, { status: 500 });
    }

    const missing = publishBlockers({
      ownershipVerifiedAt: listing.ownership_verified_at,
      agreement: agreement.data,
      photoCount: photos.count ?? 0,
    });
    if (missing.length > 0) {
      return NextResponse.json(
        { error: `Cannot publish yet: ${missing.map((m) => BLOCKER_TEXT[m]).join('; ')}.`, missing },
        { status: 400 }
      );
    }
  }

  const now = new Date().toISOString();
  const updates: Record<string, unknown> = lateCheck ? {} : { status: targetStatus };
  if (targetStatus === 'ownership_verified') updates.ownership_verified_at = now;
  if (targetStatus === 'published') {
    updates.published_at = now;
    updates.availability_confirmed_at = now;
  }

  const { data, error } = await supabaseAdmin
    .from('listings')
    .update(updates)
    .eq('id', params.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: 'Failed to update listing status.' }, { status: 500 });
  }

  await supabaseAdmin.from('audit_logs').insert({
    actor_id: auth.user.id,
    actor_email: auth.user.email,
    actor_role: auth.user.role,
    action: `listing_status_${targetStatus}`,
    entity_type: 'listings',
    entity_id: params.id,
    meta: { from: listing.status, to: lateCheck ? listing.status : targetStatus },
  });

  // SMS notification to seller when published (fire-and-forget)
  if (targetStatus === 'published') {
    void (async () => {
      const l = listing as { seller_id: string; vehicle_id: string };
      const [sellerRes, vehicleRes] = await Promise.all([
        supabaseAdmin.from('profiles').select('phone').eq('id', l.seller_id).single(),
        supabaseAdmin.from('vehicles').select('make, model').eq('id', l.vehicle_id).single(),
      ]);
      notifyListingPublished(
        sellerRes.data?.phone ?? null,
        vehicleRes.data?.make ?? '',
        vehicleRes.data?.model ?? ''
      ).catch(logFailure('Listing published SMS failed', { listingId: params.id }));
    })();
  }

  if (request.headers.get('accept')?.includes('text/html')) {
    return NextResponse.redirect(new URL(`/admin/listings/${params.id}`, request.url), 303);
  }

  return NextResponse.json({ listing: data });
}
