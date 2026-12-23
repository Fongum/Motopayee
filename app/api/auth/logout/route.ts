import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { signOut } from '@/lib/auth/server';

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('mp_access_token')?.value;

  if (accessToken) {
    await signOut(accessToken).catch(() => {});
  }

  cookieStore.delete('mp_access_token');
  cookieStore.delete('mp_refresh_token');
  cookieStore.delete('mp_user_role');

  // The account and staff headers submit a plain form, so the browser would show
  // this JSON as the page. Send those home, in the language they were using.
  if (request.headers.get('accept')?.includes('text/html')) {
    const from = request.headers.get('referer') ?? '';
    const english = /^https?:\/\/[^/]+\/en(\/|$)/.test(from);
    return new NextResponse(null, { status: 303, headers: { Location: english ? '/en' : '/' } });
  }

  return NextResponse.json({ success: true });
}
