import { requireAdmin } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { introductionSchema } from '@/lib/deals';
import { readFormOrJson } from '@/lib/form-body';
import { failed, finishStaffAction, refuse } from '@/lib/staff-action';

interface RouteParams { params: Promise<{ id: string }> }
const ROUTE = '/api/admin/leads/[id]/introductions';

/** Record that a vehicle was presented to a buyer. */
export async function POST(request: Request, props: RouteParams) {
  const { id } = await props.params;
  const auth = await requireAdmin(request);
  if (!auth.authenticated) return refuse(auth.error, auth.status);

  const parsed = introductionSchema.safeParse(await readFormOrJson(request));
  if (!parsed.success) return refuse(parsed.error.issues[0]?.message ?? 'Invalid introduction.', 400);

  const [lead, listing] = await Promise.all([
    supabaseAdmin.from('launch_leads').select('id, lead_type').eq('id', id).maybeSingle(),
    supabaseAdmin.from('listings').select('id, status').eq('id', parsed.data.listing_id).maybeSingle(),
  ]);
  const readError = lead.error ?? listing.error;
  if (readError) return failed(readError, ROUTE);
  if (!lead.data || !listing.data) return refuse('Buyer or listing not found.', 404);
  if (lead.data.lead_type !== 'buyer') return refuse('Only a buyer can be introduced to a vehicle.', 400);
  if (listing.data.status !== 'published') return refuse('This vehicle is not on offer.', 409);

  const { data, error } = await supabaseAdmin
    .from('buyer_introductions')
    .insert({ lead_id: id, listing_id: parsed.data.listing_id, viewing_at: parsed.data.viewing_at ?? null, introduced_by: auth.user.id })
    .select('id').single();
  // The first introduction is the evidence, so a second one never replaces it.
  if (error?.code === '23505') return refuse('This vehicle was already presented to this buyer.', 409);
  if (error || !data) return failed(error, ROUTE);

  return finishStaffAction(request, auth.user, {
    action: 'buyer_introduced', entityType: 'listings', entityId: parsed.data.listing_id,
    meta: { introduction_id: data.id, lead_id: id },
    back: `/admin/leads/${id}`, body: { introduction_id: data.id }, status: 201,
  });
}
