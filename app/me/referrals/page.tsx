import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser } from '@/lib/auth/server';
import type { Metadata } from 'next';
import ReferralClient from './ReferralClient';

export const metadata: Metadata = { title: 'Parrainage' };

export default async function ReferralsPage() {
  const user = await getCurrentUser();
  if (!user) redirect(await localePath('/login'));
  return <ReferralClient />;
}
