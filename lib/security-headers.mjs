/**
 * Headers sent with every response.
 *
 * Scripts and styles still allow 'unsafe-inline': Next.js puts inline scripts
 * in every page, and removing it needs a per-request nonce. The policy does
 * stop other sites framing us, scripts loading from elsewhere, forms posting
 * elsewhere, and data being sent to an unlisted host.
 */
export function securityHeaders(env = process.env) {
  const dev = env.NODE_ENV === 'development';
  // Files are uploaded to and shown from Supabase storage.
  const storage = env.NEXT_PUBLIC_SUPABASE_URL ? new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin : 'https://*.supabase.co';

  const policy = {
    'default-src': ["'self'"],
    'script-src': ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', storage, 'https://api.qrserver.com'],
    'media-src': ["'self'", 'blob:', storage],
    'font-src': ["'self'"],
    'connect-src': ["'self'", storage, ...(dev ? ['ws:'] : [])],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'none'"],
  };

  return [
    { key: 'Content-Security-Policy', value: Object.entries(policy).map(([k, v]) => `${k} ${v.join(' ')}`).join('; ') },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ];
}
