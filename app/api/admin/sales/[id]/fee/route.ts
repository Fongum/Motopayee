import { requireAdmin } from '@/lib/auth/middleware';
import { supabaseAdmin } from '@/lib/auth/server';
import { feeSchema } from '@/lib/deals';
import { readFormOrJson } from '@/lib/form-body';
import { failed, finishStaffAction, refuse } from '@/lib/staff-action';

interface RouteParams { params: Promise<{ id: string }> }
const ROUTE = '/api/admin/sales/[id]/fee';

/** The total success fee received so far for one sale. */
export async function POST(request: Request, props: RouteParams) {
  const { id } = await props.params;
  const auth = await requireAdmin(request);
  if (!auth.authenticated) return refuse(auth.error, auth.status);

  const parsed = feeSchema.safeParse(await readFormOrJson(request));
  if (!parsed.success) return refuse(parsed.error.issues[0]?.message ?? 'Invalid fee.', 400);

  const { data: sale, error: readError } = await supabaseAdmin
    .from('vehicle_sales').select('id, listing_id, fee_due_xaf, fee_collected_xaf').eq('id', id).maybeSingle();
  if (readError) return failed(readError, ROUTE);
  if (!sale) return refuse('Sale not found.', 404);
  if (parsed.data.fee_collected_xaf > Number(sale.fee_due_xaf)) return refuse('This is more than the fee due.', 400);

  const values = {
    fee_collected_xaf: parsed.data.fee_collected_xaf,
    fee_collected_on: parsed.data.fee_collected_on ?? null,
    fee_note: parsed.data.fee_note ?? null,
  };
  const { error } = await supabaseAdmin
    .from('vehicle_sales').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) return failed(error, ROUTE);

  return finishStaffAction(request, auth.user, {
    action: 'sale_fee_updated', entityType: 'listings', entityId: sale.listing_id,
    meta: { sale_id: id, previous_xaf: sale.fee_collected_xaf, ...values },
    back: `/admin/listings/${sale.listing_id}`, body: { sale_id: id },
  });
}
