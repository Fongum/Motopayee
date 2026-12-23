import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import HirePhotoManager from '@/app/(components)/HirePhotoManager';
import Link from '@/i18n/Link';
import { localePath } from '@/i18n/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import { shapeHireMedia, type HireQuery } from '@/lib/hire-query';
import { rowOrNull } from '@/lib/query-result';
import type { HireListing } from '@/lib/types';

export default async function HirePhotosPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect(await localePath('/login'));
  const t = await getTranslations('HirePhotos');

  const query = supabaseAdmin
    .from('hire_listings')
    .select('id, make, model, year, status, media:hire_listing_media(id, display_order)')
    .eq('id', id)
    .eq('owner_id', user.id)
    .in('status', ['draft', 'pending_review', 'published']);
  const shaped = shapeHireMedia(query as unknown as HireQuery) as unknown as typeof query;
  const listing = rowOrNull(await shaped.single(), 'me/hire-listings/[id]/photos') as unknown as HireListing | null;
  if (!listing) notFound();

  const vehicle = `${listing.year} ${listing.make} ${listing.model}`;
  const photoIds = (listing.media ?? []).map((photo) => photo.id);

  return (
    <div>
      <h1 className="text-2xl font-semibold text-brand-navy">{t('title', { vehicle })}</h1>
      <p className="mb-6 mt-2 text-base text-slate-700">
        {listing.status === 'published' ? t('introPublished') : photoIds.length ? t('introReview') : t('introEmpty')}
      </p>
      <HirePhotoManager listingId={listing.id} photoIds={photoIds} vehicle={vehicle} />
      <Link href="/me/hire-listings" className="mt-8 inline-block text-sm font-medium text-brand-navy underline underline-offset-4">{t('back')}</Link>
    </div>
  );
}
