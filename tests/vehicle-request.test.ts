import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMock } from './support/supabase-mock';
import { VEHICLE_REQUEST_CAMPAIGN, describeVehicleRequest, isCallablePhone, requestFromSearch } from '@/lib/vehicle-request';

let mock: SupabaseMock;
const alert = vi.fn((_input: unknown) => Promise.resolve());
vi.mock('@/lib/auth/server', () => ({ get supabaseAdmin() { return mock.client; } }));
vi.mock('@/lib/notifications', () => ({ notifyOpsCallbackRequested: (input: unknown) => alert(input) }));

const request = { lead_type: 'buyer', source: 'website', campaign_name: VEHICLE_REQUEST_CAMPAIGN, name: 'Awa', phone: '6 70 00 00 01', interest: 'Recherche : Toyota RAV4' };
const send = async (body: object) => {
  const { POST } = await import('@/app/api/leads/route');
  return POST(new Request('http://test/api/leads', { method: 'POST', body: JSON.stringify(body) }));
};
/** First the search for an earlier lead, then the save. */
const withEarlier = (lead: object | null) => {
  mock = createSupabaseMock({ launch_leads: [{ data: lead }, { data: { id: 'saved' } }] });
};
beforeEach(() => { alert.mockClear(); withEarlier(null); });

describe('a vehicle request', () => {
  it('is saved as a new buyer lead and the team is told', async () => {
    expect((await send(request)).status).toBe(201);
    expect(mock.writesTo('launch_leads')[0]).toMatchObject({ operation: 'insert', payload: { lead_type: 'buyer', status: 'new', interest: request.interest } });
    expect(alert).toHaveBeenCalledOnce();
  });

  it.each([undefined, '', '12345'])('is refused without a number to call (%s)', async (phone) => {
    expect((await send({ ...request, phone })).status).toBe(400);
    expect(mock.writes).toEqual([]);
  });

  it('leaves the other lead forms free to give an email only', async () => {
    expect((await send({ lead_type: 'dealer', name: 'Awa', email: 'a@example.test' })).status).toBe(201);
  });

  it.each(['converted', 'closed'])('from someone whose last lead is %s opens a new lead', async (status) => {
    withEarlier({ id: 'old', status, interest: 'Yaris' });
    expect((await send(request)).status).toBe(201);
    expect(mock.writesTo('launch_leads').map((w) => w.operation)).toEqual(['insert']);
    expect(alert).toHaveBeenCalledOnce();
  });

  it('for another car tells the team and keeps the earlier request on record', async () => {
    withEarlier({ id: 'old', status: 'contacted', interest: 'Yaris' });
    await send(request);
    expect(mock.writesTo('launch_leads')[0].operation).toBe('update');
    expect(JSON.stringify(mock.writesTo('launch_lead_activities'))).toContain('"previous_interest":"Yaris"');
    expect(alert).toHaveBeenCalledOnce();
  });

  it('keeps every request, new or repeated, in its own row', async () => {
    const wanted = { details: 'Toyota RAV4', budget_max_xaf: 5_000_000, timing: 'month', financing: true, locale: 'en' };
    for (const earlier of [null, { id: 'saved', status: 'contacted', interest: 'Yaris' }]) {
      withEarlier(earlier);
      await send({ ...request, city: 'Buea', request: wanted });
      expect(mock.writesTo('buyer_requests').map((w) => w.payload)).toEqual([{ ...wanted, lead_id: 'saved', city: 'Buea' }]);
      // The lead table has no such column.
      expect(mock.writesTo('launch_leads')[0].payload).not.toHaveProperty('request');
    }
    withEarlier({ id: 'saved', status: 'new', interest: request.interest });
    await send({ ...request, request: wanted });
    expect(mock.writesTo('buyer_requests')).toEqual([]);
  });

  it('sent twice does not alert the team twice', async () => {
    withEarlier({ id: 'old', status: 'new', interest: request.interest });
    await send(request);
    expect(alert).not.toHaveBeenCalled();
  });
});

describe('request text', () => {
  it('tells staff everything in one line that the API accepts', () => {
    expect(describeVehicleRequest({ vehicle: ' Toyota\n RAV4 ', budget: 5_000_000, financing: true, locale: 'en' }))
      .toBe('Recherche : Toyota RAV4, budget max 5 000 000 FCFA, souhaite un financement, à contacter en anglais');
    expect(describeVehicleRequest({ vehicle: 'x'.repeat(500), budget: 999_999_999, financing: true, locale: 'en' }).length).toBeLessThanOrEqual(240);
  });

  it('starts from the search that found nothing', () => {
    expect(requestFromSearch({ make: 'Toyota', model: 'Yaris', minYear: 2015, maxPrice: 4_500_000, financeable: true }))
      .toEqual({ vehicle: 'Toyota Yaris 2015+', budget: 4_500_000, financing: true });
    expect(requestFromSearch({})).toEqual({ vehicle: '', budget: undefined, financing: false });
  });

  it('accepts local and international numbers', () => {
    expect(['670000001', '+237 6 70 00 00 01'].every(isCallablePhone)).toBe(true);
    expect(['', 'abc', '1234567'].some(isCallablePhone)).toBe(false);
  });
});
