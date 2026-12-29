import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createSupabaseMock, testUser, type SupabaseMock } from './support/supabase-mock';
import { introductionUpdateSchema, matchReasons, pilotTable, saleSchema, staffRequestSchema, toCameroonInput, type BuyerRequest } from '@/lib/deals';

/** From a buyer's request to a collected fee. The SQL itself is tried on a local database. */

let supabase: SupabaseMock;
let signedInAs: object;
vi.mock('@/lib/auth/server', () => ({ get supabaseAdmin() { return supabase.client; } }));
vi.mock('@/lib/auth/middleware', () => ({ requireAdmin: () => Promise.resolve(signedInAs) }));
vi.mock('@/lib/error-reporting', () => ({ reportError: () => 'ID' }));

const ID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const post = (body: object) => new Request('http://localhost/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const props = { params: Promise.resolve({ id: 'x-1' }) };
const audits = () => supabase.writesTo('audit_logs').map((w) => (w.payload as { action: string }).action);

beforeEach(() => {
  signedInAs = { authenticated: true, user: testUser({ id: 'admin-1', role: 'admin' }) };
  supabase = createSupabaseMock();
});

const ROUTES = {
  requests: () => import('@/app/api/admin/leads/[id]/requests/route'),
  introductions: () => import('@/app/api/admin/leads/[id]/introductions/route'),
  introduction: () => import('@/app/api/admin/introductions/[id]/route'),
  sale: () => import('@/app/api/admin/listings/[id]/sale/route'),
  fee: () => import('@/app/api/admin/sales/[id]/fee/route'),
};

it.each(Object.entries(ROUTES))('%s is closed to anyone but an admin', async (_name, load) => {
  signedInAs = { authenticated: false, error: 'Admin access required.', status: 403 };
  expect((await (await load()).POST(post({}), props)).status).toBe(403);
  expect(supabase.writes).toEqual([]);
});

describe('introducing a buyer', () => {
  const introduce = async (listing: object | null, lead: object | null = { id: 'x-1', lead_type: 'buyer' }, saved: object = { data: { id: 'i-1' } }) => {
    supabase = createSupabaseMock({ launch_leads: { data: lead }, listings: { data: listing }, buyer_introductions: saved as { data: unknown } });
    return (await ROUTES.introductions()).POST(post({ listing_id: ID }), props);
  };

  it('is recorded with who did it', async () => {
    expect((await introduce({ id: ID, status: 'published' })).status).toBe(201);
    expect(supabase.writesTo('buyer_introductions')[0].payload).toMatchObject({ lead_id: 'x-1', listing_id: ID, introduced_by: 'admin-1' });
    expect(audits()).toEqual(['buyer_introduced']);
  });

  it('needs a vehicle on offer and a buyer', async () => {
    expect((await introduce({ id: ID, status: 'sold' })).status).toBe(409);
    expect((await introduce(null)).status).toBe(404);
    expect((await introduce({ id: ID, status: 'published' }, { id: 'x-1', lead_type: 'seller' })).status).toBe(400);
    expect(supabase.writes).toEqual([]);
  });

  it('keeps the first introduction when repeated', async () => {
    expect((await introduce({ id: ID, status: 'published' }, undefined, { data: null, error: { code: '23505' } })).status).toBe(409);
    expect(audits()).toEqual([]);
  });
});

describe('recording a sale', () => {
  const sell = async (buyer: string, result: object) => {
    supabase = createSupabaseMock({ 'rpc:record_vehicle_sale': result as { data: unknown } });
    return (await ROUTES.sale()).POST(post({ final_price_xaf: '4750000', sold_on: '2026-12-20', buyer }), props);
  };
  const saved = { data: { id: 's-1', introduction_id: ID, fee_percent: 3, fee_due_xaf: 142500 } };
  const call = () => supabase.writesTo('rpc:record_vehicle_sale')[0].payload;

  it('names the introduction only for our buyer', async () => {
    expect((await sell(ID, saved)).status).toBe(201);
    expect(call()).toEqual({ p_listing_id: 'x-1', p_final_price_xaf: 4750000, p_sold_on: '2026-12-20', p_recorded_by: 'admin-1', p_introduction_id: ID });
    expect(audits()).toEqual(['vehicle_sale_recorded']);
    await sell('other', saved);
    expect(call()).not.toHaveProperty('p_introduction_id');
  });

  it.each([['listing_not_published', 409], ['introduction_mismatch', 400], ['agreement_missing', 409], ['connection lost', 500]])(
    'answers %s with %d', async (message, status) => {
      expect((await sell(ID, { data: null, error: { message } })).status).toBe(status);
      expect(audits()).toEqual([]);
    });

  it('makes staff say who bought it', () => {
    const sale = { final_price_xaf: '1', sold_on: '2026-12-20' };
    expect(saleSchema.safeParse(sale).success).toBe(false);
    expect(saleSchema.safeParse({ ...sale, buyer: '' }).success).toBe(false);
    expect(saleSchema.safeParse({ ...sale, buyer: 'other', sold_on: '2999-01-01' }).success).toBe(false);
  });
});

describe('collecting the fee', () => {
  const collect = async (body: object) => {
    supabase = createSupabaseMock({ vehicle_sales: { data: { id: 's-1', listing_id: ID, fee_due_xaf: 142500, fee_collected_xaf: 50000 } } });
    return (await ROUTES.fee()).POST(post(body), props);
  };

  it('logs the earlier amount', async () => {
    expect((await collect({ fee_collected_xaf: '142500', fee_collected_on: '2026-12-20' })).status).toBe(200);
    expect(supabase.writesTo('audit_logs')[0].payload).toMatchObject({ meta: { previous_xaf: 50000, fee_collected_xaf: 142500 } });
  });

  it('refuses more than is due, or an amount without a date', async () => {
    expect((await collect({ fee_collected_xaf: '142501', fee_collected_on: '2026-12-20' })).status).toBe(400);
    expect((await collect({ fee_collected_xaf: '100', fee_collected_on: '' })).status).toBe(400);
    expect(supabase.writes).toEqual([]);
  });
});

describe('matching a car to a request', () => {
  const wanted = (over: Partial<BuyerRequest> = {}): BuyerRequest => ({
    id: 'r', details: 'x', make: 'toyota', model: 'Rav 4', year_min: 2012, year_max: null, budget_max_xaf: 5_000_000,
    city: 'Buéa', timing: null, financing: false, created_at: '', ...over,
  });
  const car = { asking_price: '5000000', city: 'Buea', vehicle: { make: 'Toyota', model: 'RAV4', year: 2012 } };

  it('says why it fits', () => {
    expect(matchReasons(wanted(), car)).toEqual(['Toyota', 'RAV4', 'année 2012', 'dans le budget', 'à Buea']);
  });

  it.each([{ make: 'Kia' }, { make: null }, { model: 'Yaris' }, { year_min: 2013 }, { year_max: 2011 }, { budget_max_xaf: 4_999_999 }])(
    'refuses %o', (over) => expect(matchReasons(wanted(over), car)).toBeNull());
});

describe('staff forms', () => {
  it('treats empty fields as not given', () => {
    const parsed = staffRequestSchema.parse({ details: 'RAV4', make: '', year_min: '', budget_max_xaf: '', timing: '' });
    expect(parsed.year_min).toBeUndefined();
    expect(parsed.budget_max_xaf).toBeUndefined();
    expect(staffRequestSchema.safeParse({ details: 'RAV4', year_min: '2015', year_max: '2012' }).success).toBe(false);
  });

  it('reads viewing times as Cameroon time and shows the same time back', () => {
    const { viewing_at } = introductionUpdateSchema.parse({ viewing_at: '2026-12-28T10:30' });
    expect(new Date(viewing_at as string).toISOString()).toBe('2026-12-28T09:30:00.000Z');
    expect(toCameroonInput('2026-12-28T09:30:00+00:00')).toBe('2026-12-28T10:30');
    expect(introductionUpdateSchema.safeParse({ viewing_result: 'kept' }).success).toBe(false);
  });
});

it('adds the pilot counts up by city', () => {
  const table = pilotTable([
    { city: 'buea', stage: 'sales', total: '1' }, { city: 'douala', stage: 'sales', total: 2 }, { city: 'buea', stage: 'unheard_of', total: 9 },
  ]);
  expect(table.sales).toEqual({ buea: 1, douala: 2, other: 0, unknown: 0, total: 3 });
  expect(table.fees_due.total).toBe(0);
});
