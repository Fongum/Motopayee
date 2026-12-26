import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/auth/server';
import { findMatchingLaunchLead, leadEmailKey, leadPhoneKey } from '@/lib/launch-leads';
import { recordLeadActivity } from '@/lib/launch-lead-activities';
import { isInboundLead } from '@/lib/inbound-response';
import { notifyOpsCallbackRequested } from '@/lib/notifications';
import { logFailure } from '@/lib/logger';
import { publicRequestSchema } from '@/lib/deals';
import { reportError } from '@/lib/error-reporting';
import { VEHICLE_REQUEST_CAMPAIGN, isCallablePhone } from '@/lib/vehicle-request';
import { z } from 'zod';

const schema = z.object({
  lead_type: z.enum(['seller', 'dealer', 'rental_owner', 'buyer', 'renter', 'mfi', 'inspection', 'other']),
  source: z.enum(['website', 'whatsapp', 'referral', 'facebook', 'field', 'dealer_visit', 'staff', 'other']).default('website'),
  name: z.string().trim().min(2).max(120),
  business_name: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  city: z.string().trim().max(80).optional(),
  interest: z.string().trim().max(240).optional(),
  campaign_name: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(1000).optional(),
  /** The vehicle this enquiry is about, when it came from a listing page. */
  listing_id: z.string().uuid().optional(),
  hire_listing_id: z.string().uuid().optional(),
  /** The vehicle wanted, kept apart from the lead so that a later request does not replace it. */
  request: publicRequestSchema.optional(),
}).refine((lead) => lead.campaign_name !== VEHICLE_REQUEST_CAMPAIGN || isCallablePhone(lead.phone), {
  message: 'A vehicle request needs a phone number to answer.',
  path: ['phone'],
});

/** Text the ops team. A failed SMS must not fail the request: the lead is already saved. */
function alertOps(leadId: string, lead: z.infer<typeof schema>) {
  return notifyOpsCallbackRequested({
    name: lead.name,
    phone: lead.phone ?? null,
    leadType: lead.lead_type,
    vehicle: lead.interest ?? null,
  }).catch((err) => logFailure('lead.ops_alert_failed', { leadId, err }));
}

/** The lead already holds the request as text, so failing here must not lose it. */
async function saveRequest(leadId: string, lead: z.infer<typeof schema>) {
  if (!lead.request || lead.lead_type !== 'buyer') return;
  const { error } = await supabaseAdmin
    .from('buyer_requests')
    .insert({ ...lead.request, lead_id: leadId, city: lead.city || null });
  if (error) reportError(error, { source: 'api', route: '/api/leads', leadId });
}

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid lead details.' }, { status: 400 });
  }

  const phoneKey = leadPhoneKey(parsed.data.phone);
  const emailKey = leadEmailKey(parsed.data.email);
  const contact = { ...parsed.data };
  delete contact.request;
  const payload = {
    ...contact,
    email: parsed.data.email || null,
    business_name: parsed.data.business_name || null,
    phone: parsed.data.phone || null,
    phone_key: phoneKey,
    email_key: emailKey,
    city: parsed.data.city || null,
    interest: parsed.data.interest || null,
    campaign_name: parsed.data.campaign_name || null,
    notes: parsed.data.notes || null,
    listing_id: parsed.data.listing_id ?? null,
    hire_listing_id: parsed.data.hire_listing_id ?? null,
    status: 'new',
  };

  const inbound = isInboundLead({ lead_type: parsed.data.lead_type, source: parsed.data.source, status: 'new' });
  const match = await findMatchingLaunchLead({ phoneKey, emailKey });
  // Someone who bought before and asks again is a new request. Folded into the
  // finished lead, it would never show up in the callback queue.
  const existingLead = match && inbound && ['converted', 'closed'].includes(match.status) ? null : match;
  if (existingLead) {
    const updates = {
      lead_type: parsed.data.lead_type,
      source: parsed.data.source,
      name: parsed.data.name,
      business_name: parsed.data.business_name || null,
      phone: parsed.data.phone || null,
      phone_key: phoneKey,
      email: parsed.data.email || null,
      email_key: emailKey,
      city: parsed.data.city || null,
      interest: parsed.data.interest || null,
      campaign_name: parsed.data.campaign_name || null,
      notes: parsed.data.notes || existingLead.notes || null,
      // A repeat enquirer is usually asking about a different vehicle, so the
      // newest reference wins; an enquiry with no vehicle keeps the old one.
      listing_id: parsed.data.listing_id ?? existingLead.listing_id ?? null,
      hire_listing_id: parsed.data.hire_listing_id ?? existingLead.hire_listing_id ?? null,
      status: ['converted', 'closed'].includes(existingLead.status) ? existingLead.status : 'new',
    };

    const { data, error } = await supabaseAdmin
      .from('launch_leads')
      .update(updates)
      .eq('id', existingLead.id)
      .select('id')
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Failed to submit lead.' }, { status: 500 });
    }

    await recordLeadActivity({
      leadId: existingLead.id,
      actorId: null,
      action: 'duplicate_submission',
      summary: `New ${parsed.data.source} submission matched existing lead`,
      meta: { lead_type: parsed.data.lead_type, phone_key: phoneKey, email_key: emailKey, previous_interest: existingLead.interest ?? null },
    });

    // Sending the same form twice should not text the team twice.
    const alreadyWaiting = existingLead.status === 'new' && (existingLead.interest ?? null) === updates.interest;
    if (!alreadyWaiting) await saveRequest(existingLead.id, parsed.data);
    if (inbound && !alreadyWaiting) await alertOps(existingLead.id, parsed.data);

    return NextResponse.json({ lead: data, duplicate: true });
  }

  const { data, error } = await supabaseAdmin
    .from('launch_leads')
    .insert(payload)
    .select('id')
    .single();

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to submit lead.' }, { status: 500 });
  }

  await recordLeadActivity({
    leadId: data.id,
    actorId: null,
    action: 'created',
    summary: `Lead created from ${parsed.data.source}`,
    meta: { lead_type: parsed.data.lead_type, source: parsed.data.source },
  });

  // The callback form promises a call back, so the ops team is told now rather
  // than whenever someone next opens the dashboard.
  await saveRequest(data.id, parsed.data);
  if (inbound) await alertOps(data.id, parsed.data);

  return NextResponse.json({ lead: data }, { status: 201 });
}
