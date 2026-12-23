import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/middleware';
import { saveLanguage } from '@/lib/auth/server';

const schema = z.object({ language: z.enum(['fr', 'en']) });

/** Saves the signed-in person's language, for their messages and staff screens. */
export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (!auth.authenticated) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  if (!(await saveLanguage(auth.user.id, parsed.data.language))) {
    return NextResponse.json({ error: 'Failed to save language.' }, { status: 500 });
  }
  return NextResponse.json({ language: parsed.data.language });
}
