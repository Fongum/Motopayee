import { requireAdmin } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { saleSchema } from '@/lib/deals';
import { readFormOrJson } from '@/lib/form-body';
import { failed, finishStaffAction, refuse } from '@/lib/staff-action';

interface RouteParams { params: Promise<{ id: string }> }

/** Refusals raised by record_vehicle_sale (migration 050). */
const REFUSALS: Record<string, [string, number]> = {
  listing_not_found: ['Listing not found.', 404],
  listing_not_published: ['Only a published vehicle can be sold.', 409],
  introduction_mismatch: ['This buyer was not introduced to this vehicle.', 400],
  agreement_missing: ["Record the seller's agreement first.", 409],
};

/** Record the sale and take the vehicle off the site, in one step. */
export async function POST(request: Request, props: RouteParams) {
  const { id } = await props.params;
  const auth = await requireAdmin(request);
  if (!auth.authenticated) return refuse(auth.error, auth.status);

  const parsed = saleSchema.safeParse(await readFormOrJson(request));
  if (!parsed.success) return refuse(parsed.error.issues[0]?.message ?? 'Invalid sale.', 400);

  const { buyer, final_price_xaf, sold_on } = parsed.data;
  const { data: sale, error } = await supabaseAdmin.rpc('record_vehicle_sale', {
    p_listing_id: id,
    p_final_price_xaf: final_price_xaf,
    p_sold_on: sold_on,
    p_recorded_by: auth.user.id,
    ...(buyer === 'other' ? {} : { p_introduction_id: buyer }),
  });
  const known = error && REFUSALS[error.message];
  if (known) return refuse(...known);
  if (error || !sale) return failed(error, '/api/admin/listings/[id]/sale');

  return finishStaffAction(request, auth.user, {
    action: 'vehicle_sale_recorded', entityType: 'listings', entityId: id,
    meta: { sale_id: sale.id, final_price_xaf, sold_on, introduction_id: sale.introduction_id, fee_percent: sale.fee_percent, fee_due_xaf: sale.fee_due_xaf },
    back: `/admin/listings/${id}`, body: { sale_id: sale.id, fee_due_xaf: sale.fee_due_xaf }, status: 201,
  });
}
