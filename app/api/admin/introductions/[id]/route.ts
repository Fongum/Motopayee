import { requireAdmin } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { introductionUpdateSchema } from '@/lib/deals';
import { readFormOrJson } from '@/lib/form-body';
import { failed, finishStaffAction, refuse } from '@/lib/staff-action';

interface RouteParams { params: Promise<{ id: string }> }

/** The viewing, its result, and why a buyer was lost. */
export async function POST(request: Request, props: RouteParams) {
  const { id } = await props.params;
  const auth = await requireAdmin(request);
  if (!auth.authenticated) return refuse(auth.error, auth.status);

  const parsed = introductionUpdateSchema.safeParse(await readFormOrJson(request));
  if (!parsed.success) return refuse(parsed.error.issues[0]?.message ?? 'Invalid introduction.', 400);

  const values = {
    viewing_at: parsed.data.viewing_at ?? null,
    viewing_result: parsed.data.viewing_result ?? null,
    lost_reason: parsed.data.lost_reason ?? null,
    notes: parsed.data.notes ?? null,
  };
  const { data, error } = await supabaseAdmin
    .from('buyer_introductions')
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq('id', id).select('id, lead_id, listing_id').maybeSingle();
  if (error) return failed(error, '/api/admin/introductions/[id]');
  if (!data) return refuse('Introduction not found.', 404);

  return finishStaffAction(request, auth.user, {
    action: 'buyer_introduction_updated', entityType: 'listings', entityId: data.listing_id,
    meta: { introduction_id: id, ...values }, back: `/admin/leads/${data.lead_id}`, body: { introduction_id: id },
  });
}
