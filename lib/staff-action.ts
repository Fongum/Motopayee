import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/auth/server';
import type { AuthUser } from '@/lib/auth/types';
import { reportError } from '@/lib/error-reporting';
import { wantsHtml } from '@/lib/form-body';
import type { JsonObject } from '@/lib/json';

/** What every staff form does once its change is saved: log it, then answer. */
export async function finishStaffAction(request: Request, user: AuthUser, { action, entityType, entityId, meta, back, body, status = 200 }: {
  action: string;
  entityType: string;
  entityId: string;
  meta: JsonObject;
  /** The page the form was on. */
  back: string;
  body: JsonObject;
  status?: number;
}) {
  const { error } = await supabaseAdmin.from('audit_logs').insert({
    actor_id: user.id, actor_email: user.email, actor_role: user.role,
    action, entity_type: entityType, entity_id: entityId, meta,
  });
  if (error) reportError(error, { source: 'audit_log', route: back, action });
  if (wantsHtml(request)) return NextResponse.redirect(new URL(back, request.url), 303);
  return NextResponse.json(body, { status });
}

export function refuse(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** Report a database failure and answer 500. */
export function failed(cause: unknown, route: string, error = 'Failed to save.') {
  reportError(cause, { source: 'api', route });
  return refuse(error, 500);
}
