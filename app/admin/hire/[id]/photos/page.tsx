import Link from 'next/link';
import { notFound } from 'next/navigation';
import HirePhotoManager from '@/app/(components)/HirePhotoManager';
import { requireAdminPage } from '@/lib/auth/admin-access';
import { supabaseAdmin } from '@/lib/auth/server';
import { shapeHireMedia, type HireQuery } from '@/lib/hire-query';
import { rowOrNull } from '@/lib/query-result';
import type { HireListing } from '@/lib/types';

export default async function AdminHirePhotosPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  await requireAdminPage('hire');

  const query = supabaseAdmin
    .from('hire_listings')
    .select('id, make, model, year, status, media:hire_listing_media(id, display_order)')
    .eq('id', id)
    .neq('status', 'withdrawn');
  const shaped = shapeHireMedia(query as unknown as HireQuery) as unknown as typeof query;
  const listing = rowOrNull(await shaped.single(), 'admin/hire/[id]/photos') as unknown as HireListing | null;
  if (!listing) notFound();
  const vehicle = `${listing.year} ${listing.make} ${listing.model}`;

  return (
    <div>
      <Link href="/admin/hire" className="text-sm text-[#1a3a6b] hover:underline">Retour aux locations</Link>
      <h1 className="mb-6 mt-2 text-xl font-bold text-gray-900">Photos : {vehicle}</h1>
      <HirePhotoManager listingId={listing.id} photoIds={(listing.media ?? []).map((photo) => photo.id)} vehicle={vehicle} />
    </div>
  );
}
