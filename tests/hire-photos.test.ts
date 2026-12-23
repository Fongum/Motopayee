import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createSupabaseMock, testUser, type StoredFile, type SupabaseMock } from './support/supabase-mock';
import { MAX_HIRE_PHOTOS, isAcceptedHirePhoto } from '@/lib/hire-photos';

let supabase: SupabaseMock;
let currentUser: ReturnType<typeof testUser> | null;

vi.mock('@/lib/auth/server', () => ({
  get supabaseAdmin() { return supabase.client; },
  getCurrentUser: async () => currentUser,
}));
vi.mock('@/lib/auth/middleware', () => ({
  requireAuth: async () =>
    currentUser ? { authenticated: true, user: currentUser } : { authenticated: false, error: 'Authentication required.', status: 401 },
}));

const JPG: StoredFile = { size: 200_000, contentType: 'image/jpeg' };
const photo = (n: number) => ({ id: `p${n}`, storage_path: `owner/${n}.jpg`, display_order: n });
const photos = (count: number) => Array.from({ length: count }, (_, i) => photo(i));

function setup({ status = 'pending_review', existing = [] as object[], used = [] as object[], file = JPG } = {}) {
  supabase = createSupabaseMock({
    hire_listings: { data: { id: 'h1', owner_id: 'owner', status } },
    hire_listing_media: [{ data: existing }, { data: used }, { data: { id: 'new' } }],
  }, { storedFile: file });
}
const send = (body: object, method = 'POST') =>
  new Request('http://localhost/x', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const params = { params: Promise.resolve({ id: 'h1' }) };
const attach = async (path = 'owner/a.jpg') =>
  (await import('@/app/api/hire/[id]/photos/route')).POST(send({ storage_path: path }), params);
const askUrl = async (body: object = { contentType: 'image/jpeg', size: 1000 }) =>
  (await import('@/app/api/hire/[id]/photos/upload-url/route')).POST(send(body), params);
const one = async (method: 'PATCH' | 'DELETE', photoId: string) =>
  (await import('@/app/api/hire/[id]/photos/[photoId]/route'))[method](new Request('http://localhost/x', { method }), {
    params: Promise.resolve({ id: 'h1', photoId }),
  });
const mediaWrites = () => supabase.writesTo('hire_listing_media');

beforeEach(() => {
  currentUser = testUser({ id: 'owner' });
  vi.resetModules();
});

describe('who may change rental photos', () => {
  it.each([[null, 401], [testUser({ id: 'other' }), 404], [testUser({ id: 'i', role: 'inspector' }), 404]])('refuses others', async (user, status) => {
    for (const act of [askUrl, attach, () => one('PATCH', 'p1'), () => one('DELETE', 'p1')]) {
      setup({ existing: photos(2) });
      currentUser = user;
      expect((await act()).status).toBe(status);
      expect(mediaWrites()).toEqual([]);
      expect(supabase.removedFiles).toEqual([]);
    }
  });

  it('refuses a withdrawn vehicle, and a suspended one unless staff', async () => {
    setup({ status: 'withdrawn' });
    expect((await attach()).status).toBe(400);
    setup({ status: 'suspended' });
    expect((await attach()).status).toBe(400);
    currentUser = testUser({ id: 'boss', role: 'admin' });
    setup({ status: 'suspended' });
    expect((await attach('boss/a.jpg')).status).toBe(201);
  });
});

describe('adding a photo', () => {
  it('names the file itself and puts it in the public bucket', async () => {
    setup();
    const { path, signedUrl } = await (await askUrl()).json();
    expect(path).toMatch(/^owner\/[0-9a-f-]{36}\.jpg$/);
    expect(signedUrl).toContain('/listing-media/');
  });

  it('refuses videos, documents and large files', async () => {
    for (const body of [{ contentType: 'video/mp4', size: 10 }, { contentType: 'image/svg+xml', size: 10 }, { contentType: 'image/jpeg', size: 11 * 1024 * 1024 }]) {
      setup();
      expect((await askUrl(body)).status).toBe(400);
    }
    expect(isAcceptedHirePhoto('image/webp', 5000)).toBe(true);
  });

  it('saves it last, and records who added it', async () => {
    setup({ existing: photos(3) });
    expect((await attach()).status).toBe(201);
    expect(mediaWrites()[0].payload).toMatchObject({ hire_listing_id: 'h1', bucket: 'listing-media', asset_type: 'photo', display_order: 3, uploaded_by: 'owner' });
    expect(supabase.writesTo('audit_logs')).toHaveLength(1);
  });

  it('checks the stored file, not what the browser says', async () => {
    for (const file of [null, { size: 10, contentType: 'video/mp4' }, { size: 11 * 1024 * 1024, contentType: 'image/jpeg' }]) {
      setup({ file });
      expect((await attach()).status).toBe(400);
      expect(mediaWrites()).toEqual([]);
    }
  });

  it("refuses another person's file, a reused file and one photo too many", async () => {
    setup();
    expect((await attach('other/a.jpg')).status).toBe(400);
    setup({ used: [{ id: 'p9' }] });
    expect((await attach()).status).toBe(400);
    setup({ existing: photos(MAX_HIRE_PHOTOS) });
    expect((await attach()).status).toBe(400);
    setup({ existing: photos(MAX_HIRE_PHOTOS) });
    expect((await askUrl()).status).toBe(400);
    expect(mediaWrites()).toEqual([]);
  });
});

describe('removing and ordering', () => {
  it('removes the record and the file', async () => {
    setup({ existing: photos(2) });
    expect((await one('DELETE', 'p1')).status).toBe(200);
    expect(mediaWrites().map((w) => w.operation)).toEqual(['delete']);
    expect(supabase.removedFiles).toEqual(['owner/1.jpg']);
  });

  it('keeps the last photo of a published vehicle only', async () => {
    setup({ status: 'published', existing: photos(1) });
    expect((await one('DELETE', 'p0')).status).toBe(400);
    expect(mediaWrites()).toEqual([]);
    setup({ existing: photos(1) });
    expect((await one('DELETE', 'p0')).status).toBe(200);
  });

  it('puts the main photo before the others', async () => {
    setup({ existing: photos(3) });
    expect((await one('PATCH', 'p2')).status).toBe(200);
    expect(mediaWrites()[0].payload).toEqual({ display_order: -1 });
  });

  it("does not touch another vehicle's photo", async () => {
    setup({ existing: photos(2) });
    expect((await one('DELETE', 'elsewhere')).status).toBe(404);
    expect((await one('PATCH', 'elsewhere')).status).toBe(404);
    expect(mediaWrites()).toEqual([]);
  });
});

describe('seeing a rental photo', () => {
  const see = async (status: string, user: typeof currentUser, bucket = 'listing-media') => {
    supabase = createSupabaseMock({ hire_listing_media: { data: { storage_path: 'owner/a.jpg', bucket, listing: { status, owner_id: 'owner' } } } });
    currentUser = user;
    return (await import('@/app/api/files/hire-photo/[id]/route')).GET(new Request('http://localhost/x'), { params: Promise.resolve({ id: 'p1' }) });
  };

  it('is public once published', async () => {
    const response = await see('published', null);
    expect(response.status).toBe(302);
    expect(response.headers.get('Cache-Control')).toContain('public');
  });

  it('is for the owner and staff before that, and never cached', async () => {
    expect((await see('pending_review', null)).status).toBe(404);
    expect((await see('pending_review', testUser({ id: 'other' }))).status).toBe(404);
    for (const user of [testUser({ id: 'owner' }), testUser({ role: 'admin' })]) {
      const response = await see('pending_review', user);
      expect(response.status).toBe(302);
      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    }
  });

  it('never opens the private bucket', async () => {
    expect((await see('published', testUser({ role: 'admin' }), 'documents-private')).status).toBe(404);
    expect(supabase.signedUrls).toEqual([]);
  });
});

it('no page loads photos from the private document address', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
    const path = join(dir, n);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.tsx') ? [path] : [];
  });
  const all = files('app');
  expect(all.length).toBeGreaterThan(50);
  expect(all.filter((path) => readFileSync(path, 'utf8').includes('signed-url?path='))).toEqual([]);
});
