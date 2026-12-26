import { requireAdmin } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { staffRequestSchema } from '@/lib/deals';
import { readFormOrJson } from '@/lib/form-body';
import { failed, finishStaffAction, refuse } from '@/lib/staff-action';

interface RouteParams { params: Promise<{ id: string }> }
const ROUTE = '/api/admin/leads/[id]/requests';

/** Staff add a buyer's request, or complete one during the call. */
export async function POST(request: Request, props: RouteParams) {
  const { id } = await props.params;
  const auth = await requireAdmin(request);
  if (!auth.authenticated) return refuse(auth.error, auth.status);

  const parsed = staffRequestSchema.safeParse(await readFormOrJson(request));
  if (!parsed.success) return refuse(parsed.error.issues[0]?.message ?? 'Invalid request.', 400);

  const { request_id, ...given } = parsed.data;
  // A field staff emptied is cleared, not left as it was.
  const values = {
    details: given.details,
    make: given.make ?? null,
    model: given.model ?? null,
    year_min: given.year_min ?? null,
    year_max: given.year_max ?? null,
    budget_max_xaf: given.budget_max_xaf ?? null,
    city: given.city ?? null,
    timing: given.timing ?? null,
  };

  const { data: lead, error: leadError } = await supabaseAdmin
    .from('launch_leads').select('id, lead_type').eq('id', id).maybeSingle();
  if (leadError) return failed(leadError, ROUTE);
  if (!lead) return refuse('Lead not found.', 404);
  if (lead.lead_type !== 'buyer') return refuse('Only a buyer can have a vehicle request.', 400);

  const { data, error } = request_id
    ? await supabaseAdmin.from('buyer_requests').update({ ...values, updated_at: new Date().toISOString() })
      .eq('id', request_id).eq('lead_id', id).select('id').maybeSingle()
    : await supabaseAdmin.from('buyer_requests').insert({ ...values, lead_id: id }).select('id').maybeSingle();
  if (error) return failed(error, ROUTE);
  if (!data) return refuse('Request not found.', 404);

  return finishStaffAction(request, auth.user, {
    action: request_id ? 'buyer_request_updated' : 'buyer_request_added',
    entityType: 'launch_leads', entityId: id, meta: { request_id: data.id, ...values },
    back: `/admin/leads/${id}`, body: { request_id: data.id }, status: request_id ? 200 : 201,
  });
}
