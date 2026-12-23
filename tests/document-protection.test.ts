import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createSupabaseMock, testUser, type SupabaseMock } from './support/supabase-mock';
import { isOwnUploadPath, isAcceptedUpload } from '@/lib/uploads';
import { securityHeaders } from '@/lib/security-headers.mjs';
import { serializeJsonLd } from '@/app/(components)/JsonLd';

/** Identity papers and bank statements: who may open them, and what is recorded. */

let supabase: SupabaseMock;
let currentUser = testUser();

vi.mock('@/lib/auth/server', () => ({
  get supabaseAdmin() {
    return supabase.client;
  },
}));

const signedIn = () => Promise.resolve({ authenticated: true, user: currentUser });
vi.mock('@/lib/auth/middleware', () => ({
  authenticateRequest: () => signedIn(),
  requireBuyer: () => signedIn(),
  requireSeller: () => signedIn(),
  requireStaff: () => signedIn(),
  requireAdmin: () => signedIn(),
  requireFieldAgent: () => signedIn(),
}));

const post = (body: unknown) =>
  new Request('http://localhost/api/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

beforeEach(() => {
  currentUser = testUser();
  vi.resetModules();
});

const logged = () => supabase.writesTo('audit_logs').map((w) => (w.payload as { action: string }).action);

const doc = (over = {}) => ({
  id: 'doc-1', bucket: 'documents-private', storage_path: 'buyer-1/a.pdf', uploader_id: 'buyer-1',
  entity_type: 'application', entity_id: 'app-1', ...over,
});

describe('GET /api/files/signed-url', () => {
  const open = async (user: Parameters<typeof testUser>[0], fixtures = {}, document = doc()) => {
    currentUser = testUser(user);
    supabase = createSupabaseMock({ documents: { data: document }, ...fixtures });
    const { GET } = await import('@/app/api/files/signed-url/route');
    return GET(new Request('http://localhost/api/files/signed-url?doc=doc-1'));
  };
  const assignedTo = (id: string) => ({ financing_applications: { data: { verifier_id: id } } });
  const listingPaper = doc({ entity_type: 'listing', entity_id: 'l-1', storage_path: 'seller-1/a.pdf', uploader_id: 'seller-1' });

  it.each([
    ['the person who sent it', { id: 'buyer-1' }, {}],
    ['an admin', { id: 'x', role: 'admin' }, {}],
    ['the assigned verifier', { id: 'v-1', role: 'verifier' }, assignedTo('v-1')],
  ])('opens for %s and records it', async (_who, user, fixtures) => {
    const response = await open(user, fixtures);
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://signed.test/documents-private/buyer-1/a.pdf');
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(logged()).toEqual(['document_opened']);
  });

  it.each([
    ['another buyer', { id: 'buyer-2' }, {}],
    ['a verifier on another file', { id: 'v-2', role: 'verifier' }, assignedTo('v-1')],
    ['a verifier when nobody is assigned', { id: 'v-2', role: 'verifier' }, { financing_applications: { data: { verifier_id: null } } }],
    ['an inspector', { id: 'i-1', role: 'inspector' }, assignedTo('i-1')],
    ['a field agent', { id: 'f-1', role: 'field_agent' }, assignedTo('f-1')],
    ['a finance partner', { id: 'm-1', role: 'mfi_partner' }, {}],
  ])('refuses %s, signs nothing and records the attempt', async (_who, user, fixtures) => {
    const response = await open(user, fixtures);
    expect(response.status).toBe(403);
    expect(supabase.signedUrls).toEqual([]);
    expect(logged()).toEqual(['document_access_refused']);
  });

  it('opens vehicle papers for staff on that listing only', async () => {
    const listings = { listings: { data: { verifier_id: null, inspector_id: 'i-1', field_agent_id: null } } };
    expect((await open({ id: 'i-1', role: 'inspector' }, listings, listingPaper)).status).toBe(307);
    expect((await open({ id: 'i-2', role: 'inspector' }, listings, listingPaper)).status).toBe(403);
    // Assigned as inspector, but no longer one.
    expect((await open({ id: 'i-1', role: 'field_agent' }, listings, listingPaper)).status).toBe(403);
  });

  it("refuses a record pointing at someone else's file, even to an admin", async () => {
    const planted = doc({ storage_path: 'victim/a.pdf', uploader_id: 'buyer-1' });
    expect((await open({ id: 'buyer-1' }, {}, planted)).status).toBe(403);
    expect((await open({ id: 'x', role: 'admin' }, {}, planted)).status).toBe(403);
    expect(supabase.signedUrls).toEqual([]);
  });

  it('does not open a file it could not record', async () => {
    const response = await open({ id: 'buyer-1' }, { audit_logs: { data: null, error: { message: 'down' } } });
    expect(response.status).toBe(500);
    expect(supabase.signedUrls).toEqual([]);
  });

  it('has no way to sign a path given by the caller', async () => {
    expect(await import('@/app/api/files/signed-url/route')).not.toHaveProperty('POST');
  });
});

describe('GET /api/import-documents/[id]/signed-url', () => {
  const open = async (user: Parameters<typeof testUser>[0]) => {
    currentUser = testUser(user);
    supabase = createSupabaseMock({
      import_documents: { data: { id: 'd-1', order_id: 'o-1', bucket: 'documents-private', storage_path: 'admin-1/a.pdf', uploader_id: 'admin-1' } },
      import_orders: { data: { buyer_id: 'buyer-1' } },
    });
    const { GET } = await import('@/app/api/import-documents/[id]/signed-url/route');
    return (await GET(new Request('http://localhost/x'), { params: Promise.resolve({ id: 'd-1' }) })).status;
  };

  it('opens for the buyer of the order and admins only', async () => {
    expect(await open({ id: 'buyer-1' })).toBe(307);
    expect(await open({ id: 'admin-1', role: 'admin' })).toBe(307);
    expect(await open({ id: 'buyer-2' })).toBe(403);
    expect(await open({ id: 'i-1', role: 'inspector' })).toBe(403);
  });
});

describe('recording an uploaded file', () => {
  const routes = {
    application: () => import('@/app/api/applications/[id]/docs/route'),
    listing: () => import('@/app/api/seller/listings/[id]/docs/route'),
    import: () => import('@/app/api/admin/imports/orders/[id]/documents/route'),
    media: () => import('@/app/api/field/listings/[id]/media/route'),
  };
  const bodies = {
    application: { doc_type: 'id_national' }, listing: { doc_type: 'ownership_title' }, import: { doc_type: 'title' }, media: {},
  };
  const tables = { application: 'documents', listing: 'documents', import: 'import_documents', media: 'media_assets' };

  const send = async (kind: keyof typeof routes, body: object, storedFile?: Parameters<typeof createSupabaseMock>[1]) => {
    currentUser = testUser({ id: 'me' });
    supabase = createSupabaseMock({
      financing_applications: { data: { id: 'x', buyer_id: 'me', status: 'draft' } },
      listings: { data: { id: 'x', seller_id: 'me', field_agent_id: 'me', status: 'draft' } },
      import_orders: { data: { id: 'x' } },
      documents: { data: { id: 'd' } }, import_documents: { data: { id: 'd' } }, media_assets: { data: { id: 'd' } },
    }, storedFile);
    const { POST } = await routes[kind]();
    return POST(post({ ...bodies[kind], filename: 'a.pdf', ...body }), { params: Promise.resolve({ id: 'x' }) });
  };

  it.each(['application', 'listing', 'import', 'media'] as const)('%s: refuses a path in another person’s folder', async (kind) => {
    for (const storage_path of ['victim/a.pdf', 'me/../victim/a.pdf', 'me/%2e%2e%2fvictim%2fa.pdf', '../victim/a.pdf']) {
      expect((await send(kind, { storage_path })).status).toBe(400);
      expect(supabase.writesTo(tables[kind])).toEqual([]);
    }
  });

  it('refuses another bucket', async () => {
    expect((await send('application', { storage_path: 'me/a.pdf', bucket: 'listing-media' })).status).toBe(400);
    expect((await send('media', { storage_path: 'me/a.jpg', bucket: 'documents-private' })).status).toBe(400);
  });

  it('refuses a file that is missing, too large or of the wrong type', async () => {
    for (const storedFile of [null, { size: 21 * 1024 * 1024, contentType: 'application/pdf' }, { size: 10, contentType: 'text/html' }]) {
      expect((await send('application', { storage_path: 'me/a.pdf' }, { storedFile })).status).toBe(400);
      expect(supabase.writesTo('documents')).toEqual([]);
    }
  });

  it('saves the size and type storage reports, not what the browser says', async () => {
    const response = await send('application', { storage_path: 'me/a.pdf', content_type: 'image/png', file_size_bytes: 1 });
    expect(response.status).toBe(201);
    expect(supabase.writesTo('documents')[0].payload).toMatchObject({ content_type: 'application/pdf', file_size_bytes: 1000, uploader_id: 'me' });
  });
});

describe('POST /api/files/upload-url', () => {
  const ask = async (role: string, body: object) => {
    currentUser = testUser({ id: 'me', role });
    supabase = createSupabaseMock();
    const { POST } = await import('@/app/api/files/upload-url/route');
    return POST(post({ bucket: 'documents-private', filename: 'a.exe', contentType: 'application/pdf', ...body }));
  };

  it('names the file itself', async () => {
    const response = await ask('buyer', { size: 10 });
    expect(response.status).toBe(200);
    expect((await response.json()).path).toMatch(/^me\/[0-9a-f-]{36}\.pdf$/);
  });

  it('refuses other types and large files with a reason', async () => {
    const html = await ask('buyer', { contentType: 'text/html' });
    expect(html.status).toBe(400);
    expect((await html.json()).error).toContain('20 Mo');
    expect((await ask('buyer', { size: 21 * 1024 * 1024 })).status).toBe(400);
    expect((await ask('buyer', { contentType: 'constructor' })).status).toBe(400);
  });

  it('keeps public photos to field agents and admins', async () => {
    const photo = { bucket: 'listing-media', contentType: 'image/jpeg' };
    expect((await ask('buyer', photo)).status).toBe(403);
    expect((await ask('field_agent', photo)).status).toBe(200);
  });
});

describe('POST /api/admin/documents/[id]/verify', () => {
  it('refuses staff who may not open the document', async () => {
    currentUser = testUser({ id: 'i-2', role: 'inspector' });
    supabase = createSupabaseMock({ documents: { data: doc() }, financing_applications: { data: { verifier_id: 'v-1' } } });
    const { POST } = await import('@/app/api/admin/documents/[id]/verify/route');
    expect((await POST(post({}), { params: Promise.resolve({ id: 'doc-1' }) })).status).toBe(403);
    expect(supabase.writesTo('documents')).toEqual([]);
  });
});

describe('small rules', () => {
  it('paths and uploads', () => {
    expect(isOwnUploadPath('me/3f2a.pdf', 'me')).toBe(true);
    for (const path of ['me/', 'me', 'me/..', 'me/a/b.pdf', 'me/a.pdf?x', '/me/a.pdf']) expect(isOwnUploadPath(path, 'me')).toBe(false);
    expect(isAcceptedUpload('documents-private', 'application/pdf', 0)).toBe(false);
  });

  it('listing text cannot close the structured data script', () => {
    const out = serializeJsonLd({ color: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('<');
    expect(JSON.parse(out).color).toBe('</script><script>alert(1)</script>');
  });

  it('sends the security headers', () => {
    const headers = Object.fromEntries(
      securityHeaders({ NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co/' }).map((h) => [h.key, h.value]),
    );
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(headers['Content-Security-Policy']).toContain("connect-src 'self' https://abc.supabase.co");
    expect(headers['Content-Security-Policy']).not.toContain('unsafe-eval');
  });
});
