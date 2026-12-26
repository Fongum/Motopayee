import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createSupabaseMock, testUser, type SupabaseMock } from './support/supabase-mock';
import {
  agreementSchema, needsAvailabilityCheck, publishBlockers, standardFeePercent, todayInCameroon,
} from '@/lib/seller-agreements';

/** A vehicle goes public only with its seller's recorded agreement. */

let supabase: SupabaseMock;
let currentUser = testUser();

vi.mock('@/lib/auth/server', () => ({
  get supabaseAdmin() {
    return supabase.client;
  },
}));
const signedIn = () => Promise.resolve({ authenticated: true, user: currentUser });
vi.mock('@/lib/auth/middleware', () => ({ requireAdmin: () => signedIn(), requireStaff: () => signedIn() }));
vi.mock('@/lib/notifications', () => ({ notifyListingPublished: () => Promise.resolve() }));
vi.mock('@/lib/error-reporting', () => ({ reportError: () => 'ID' }));

beforeEach(() => {
  currentUser = testUser({ id: 'staff-1', role: 'admin' });
  vi.resetModules();
});

const props = { params: Promise.resolve({ id: 'l-1' }) };
const send = (body: unknown) =>
  new Request('http://localhost/api/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const consent = { text_allowed: true, photos_allowed: true };
const listing = (over = {}) => ({
  id: 'l-1', status: 'inspected', seller_id: 's-1', vehicle_id: 'v-1', ownership_verified_at: '2026-12-01T00:00:00Z', ...over,
});

describe('publishing', () => {
  const move = async (status: string, row: object, { agreement = { data: consent } as object, photos = 1 } = {}) => {
    supabase = createSupabaseMock({
      listings: { data: row },
      seller_agreements: agreement as { data: unknown },
      media_assets: { data: null, count: photos },
    });
    const { POST } = await import('@/app/api/admin/listings/[id]/publish/route');
    return POST(send({ status }), props);
  };
  const update = () => supabase.writesTo('listings')[0]?.payload as Record<string, unknown> | undefined;

  it('publishes a complete listing and starts its availability clock', async () => {
    expect((await move('published', listing())).status).toBe(200);
    expect(update()).toMatchObject({ status: 'published' });
    expect(update()?.availability_confirmed_at).toBe(update()?.published_at);
  });

  it.each([
    ['ownership', listing({ ownership_verified_at: null }), {}],
    ['agreement', listing(), { agreement: { data: null } }],
    ['agreement', listing(), { agreement: { data: { ...consent, photos_allowed: false } } }],
    ['photos', listing(), { photos: 0 }],
  ])('refuses without %s', async (missing, row, fixtures) => {
    const response = await move('published', row, fixtures);
    expect(response.status).toBe(400);
    expect((await response.json()).missing).toEqual([missing]);
    expect(supabase.writes).toEqual([]);
  });

  it('answers 500, not "no agreement", when the agreement cannot be read', async () => {
    expect((await move('published', listing(), { agreement: { data: null, error: { message: 'down' } } })).status).toBe(500);
    expect(supabase.writes).toEqual([]);
  });

  it('lets staff submit a draft they entered, but not publish it', async () => {
    expect((await move('ownership_submitted', listing({ status: 'draft' }))).status).toBe(200);
    expect((await move('published', listing({ status: 'draft' }))).status).toBe(400);
  });

  it('dates the ownership check', async () => {
    await move('ownership_verified', listing({ status: 'ownership_submitted', ownership_verified_at: null }));
    expect(update()).toMatchObject({ status: 'ownership_verified', ownership_verified_at: expect.any(String) });
  });

  it('records a skipped ownership check without moving the listing back', async () => {
    expect((await move('ownership_verified', listing({ ownership_verified_at: null }))).status).toBe(200);
    expect(Object.keys(update() ?? {})).toEqual(['ownership_verified_at']);
    // Already verified, or never submitted: nothing to catch up on.
    expect((await move('ownership_verified', listing())).status).toBe(400);
    expect((await move('ownership_verified', listing({ status: 'draft', ownership_verified_at: null }))).status).toBe(400);
  });
});

describe('recording an agreement', () => {
  const form = (over = {}) => ({
    agreed_by_name: 'Test Seller', signer_capacity: 'owner', agreed_on: '2026-12-20',
    text_allowed: 'on', photos_allowed: 'on', proof_type: 'whatsapp', proof_reference: 'Message du 20/12, 14h05', ...over,
  });
  const record = async (body: object, { role = 'seller_individual', status = 'draft' } = {}) => {
    supabase = createSupabaseMock({
      listings: { data: { id: 'l-1', status, seller: { role } } },
      seller_agreements: { data: { id: 'a-1' } },
    });
    const { POST } = await import('@/app/api/admin/listings/[id]/agreement/route');
    return POST(send(body), props);
  };
  const saved = () => supabase.writesTo('seller_agreements')[0]?.payload as Record<string, unknown> | undefined;

  it.each([['seller_individual', 3], ['seller_dealer', 0]])('charges a %s %d%%', async (role, fee) => {
    expect((await record(form(), { role })).status).toBe(201);
    expect(saved()).toMatchObject({ fee_percent: fee, listing_id: 'l-1', recorded_by: 'staff-1', ...consent });
    expect(supabase.writesTo('audit_logs')).toHaveLength(1);
  });

  it('lets only an admin agree a different fee', async () => {
    expect((await record(form({ fee_percent: '2' }))).status).toBe(201);
    expect(saved()?.fee_percent).toBe(2);
    currentUser = testUser({ role: 'field_agent' });
    expect((await record(form({ fee_percent: '2' }))).status).toBe(403);
    expect(saved()).toBeUndefined();
    expect((await record(form({ fee_percent: '3' }))).status).toBe(201);
  });

  it.each([
    ['no photo permission', { photos_allowed: undefined }],
    ['no proof', { proof_reference: ' ' }],
    ['a future date', { agreed_on: '2999-01-01' }],
    ['a fee above 10%', { fee_percent: '30' }],
  ])('refuses %s', async (_what, over) => {
    expect((await record(form(over))).status).toBe(400);
    expect(supabase.writes).toEqual([]);
  });

  it.each(['sold', 'withdrawn'])('refuses to change the terms of a %s listing', async (status) => {
    expect((await record(form(), { status })).status).toBe(409);
    expect(supabase.writes).toEqual([]);
  });

  it('accepts fees with decimals and a blank fee', () => {
    for (const fee_percent of ['2.3', '1.15', '0', '']) expect(agreementSchema.safeParse(form({ fee_percent })).success).toBe(true);
  });
});

describe('rules', () => {
  it('lists everything missing at once', () => {
    expect(publishBlockers({ ownershipVerifiedAt: null, agreement: null, photoCount: 0 })).toEqual(['ownership', 'agreement', 'photos']);
    expect(standardFeePercent(undefined)).toBe(3);
  });

  it('uses the date in Cameroon', () => {
    expect(todayInCameroon(new Date('2026-12-26T23:30:00Z'))).toBe('2026-12-27');
  });

  it('asks for a new availability check after seven days', () => {
    const now = new Date('2026-12-26T12:00:00Z');
    const check = (availability_confirmed_at: string | null, status = 'published') =>
      needsAvailabilityCheck({ status, availability_confirmed_at }, now);
    expect(check(null)).toBe(true);
    expect(check('2026-12-19T11:59:00Z')).toBe(true);
    expect(check('2026-12-19T12:01:00Z')).toBe(false);
    expect(check(null, 'sold')).toBe(false);
  });
});

describe('availability', () => {
  it('confirms only a published listing', async () => {
    const { POST } = await import('@/app/api/admin/listings/[id]/availability/route');
    supabase = createSupabaseMock({ listings: { data: null } });
    expect((await POST(send({}), props)).status).toBe(409);
    expect(supabase.writesTo('audit_logs')).toEqual([]);
    supabase = createSupabaseMock({ listings: { data: { id: 'l-1' } } });
    expect((await POST(send({}), props)).status).toBe(200);
    expect(supabase.writesTo('audit_logs')).toHaveLength(1);
  });
});
