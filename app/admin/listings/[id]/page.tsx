import { supabaseAdmin } from '@/lib/auth/server';
import { rowOrNull } from '@/lib/query-result';
import { requireAdminPage } from '@/lib/auth/admin-access';
import { isAdminRole } from '@/lib/auth/roles';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Inspection, Listing } from '@/lib/types';
import { canOpenListingDocuments } from '@/lib/document-access';
import { fetchDocumentsFor } from '@/lib/documents.server';
import { DOCUMENT_STAFF_COLUMNS } from '@/lib/documents';
import {
  needsAvailabilityCheck, needsLateOwnershipCheck, publishBlockers, standardFeePercent, type PublishBlocker,
} from '@/lib/seller-agreements';
import { latestAgreement } from '@/lib/seller-agreements.server';
import SellerAgreementCard from './SellerAgreementCard';

const BLOCKER_LABELS: Record<PublishBlocker, string> = {
  ownership: 'la propriété n’est pas vérifiée',
  agreement: 'l’accord du vendeur n’est pas enregistré',
  photos: 'il manque au moins une photo',
};

function formatXAF(amount: number) {
  return new Intl.NumberFormat('fr-CM', { style: 'currency', currency: 'XAF', maximumFractionDigits: 0 }).format(amount);
}

export default async function AdminListingDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const user = await requireAdminPage('listings');

  const result = await supabaseAdmin
    .from('listings')
    .select(`
      *,
      vehicle:vehicles(*),
      seller:profiles!seller_id(id, email, full_name, phone, role),
      field_agent:profiles!field_agent_id(id, email, full_name),
      inspector:profiles!inspector_id(id, email, full_name),
      verifier:profiles!verifier_id(id, email, full_name),
      inspections(*)
    `)
    .eq('id', params.id)
    .single();

  const data = rowOrNull(result, 'admin/listings/[id]');
  if (!data) notFound();

  const listing = data as unknown as Listing & {
    seller?: { id: string; email: string; full_name?: string; phone?: string; role: string };
    field_agent?: { id: string; email: string; full_name?: string } | null;
    inspector?: { id: string; email: string; full_name?: string } | null;
    verifier?: { id: string; email: string; full_name?: string } | null;
    inspections?: Inspection[];
    documents?: Array<{ id: string; filename: string; doc_type: string; verified?: boolean }>;
  };

  // Fetched separately: documents is polymorphic and cannot be embedded.
  listing.documents = await fetchDocumentsFor('listing', params.id, DOCUMENT_STAFF_COLUMNS) as unknown as typeof listing.documents;
  const canOpenDocuments = canOpenListingDocuments(user, listing);
  const [agreementResult, photos] = await Promise.all([
    latestAgreement(params.id),
    supabaseAdmin.from('media_assets').select('id', { count: 'exact', head: true }).eq('listing_id', params.id).eq('asset_type', 'photo'),
  ]);
  const agreement = rowOrNull(agreementResult, 'admin/listings/[id] agreement');
  const missing = publishBlockers({
    ownershipVerifiedAt: listing.ownership_verified_at,
    agreement,
    photoCount: photos.count ?? 0,
  });
  const closed = listing.status === 'sold' || listing.status === 'withdrawn';
  const lateOwnershipCheck = needsLateOwnershipCheck(listing);
  const v = listing.vehicle;
  const latestInspection = (listing.inspections ?? []).length > 0
    ? [...(listing.inspections ?? [])].sort((a, b) => (
      new Date(b.inspected_at ?? b.created_at).getTime() - new Date(a.inspected_at ?? a.created_at).getTime()
    ))[0]
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/admin/listings" className="text-sm text-[#1a3a6b] hover:text-[#3d9e3d]">← Annonces</Link>
        <h1 className="text-2xl font-bold text-gray-900">
          {v ? `${v.year} ${v.make} ${v.model}` : 'Annonce'}
        </h1>
        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
          {listing.status.replace(/_/g, ' ')}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Vehicle details */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
          <h2 className="font-semibold text-gray-900">Véhicule</h2>
          {v && (
            <dl className="text-sm space-y-1">
              {[
                ['Marque/Modèle', `${v.make} ${v.model}`],
                ['Année', v.year],
                ['Kilométrage', `${v.mileage_km.toLocaleString()} km`],
                ['Carburant', v.fuel_type],
                ['Transmission', v.transmission],
                ['Couleur', v.color ?? '—'],
                ['Cylindrée', v.engine_cc ? `${v.engine_cc} cc` : '—'],
                ['Grade', v.condition_grade ?? 'Non inspecté'],
              ].map(([label, value]) => (
                <div key={label as string} className="flex justify-between border-b border-gray-50 py-1">
                  <dt className="text-gray-500">{label}</dt>
                  <dd className="font-medium text-gray-800">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* Pricing + Assignment */}
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-3">
            <h2 className="font-semibold text-gray-900">Prix</h2>
            <div className="text-sm space-y-1">
              <div className="flex justify-between"><span className="text-gray-500">Demandé</span><span className="font-semibold">{formatXAF(listing.asking_price)}</span></div>
              {listing.suggested_price && <div className="flex justify-between"><span className="text-gray-500">Suggéré</span><span>{formatXAF(listing.suggested_price)}</span></div>}
              {listing.price_band && <div className="flex justify-between"><span className="text-gray-500">Bande</span><span className="capitalize">{listing.price_band}</span></div>}
              <div className="flex justify-between"><span className="text-gray-500">Finançable</span><span>{listing.financeable ? 'Oui' : 'Non'}</span></div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-2">
            <h2 className="font-semibold text-gray-900 mb-3">Équipe assignée</h2>
            {[
              { role: 'Agent terrain', data: listing.field_agent },
              { role: 'Inspecteur', data: listing.inspector },
              { role: 'Vérificateur', data: listing.verifier },
            ].map(({ role, data: agent }) => (
              <div key={role} className="flex justify-between text-sm border-b border-gray-50 py-1">
                <span className="text-gray-500">{role}</span>
                <span className="text-gray-800">{agent ? (agent.full_name ?? agent.email) : <span className="text-gray-400">Non assigné</span>}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {latestInspection && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold text-gray-900">Dernier rapport d&apos;inspection</h2>
              <p className="mt-1 text-xs text-gray-500">
                Soumis le {new Date(latestInspection.inspected_at).toLocaleDateString('fr-FR')}
              </p>
            </div>
            <span className="rounded-full bg-purple-50 px-3 py-1 text-sm font-semibold text-purple-700">
              Grade {latestInspection.condition_grade}
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Financable</p>
              <p className="mt-1 font-semibold text-gray-900">{latestInspection.financeable ? 'Oui' : 'Non'}</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Reparations min.</p>
              <p className="mt-1 font-semibold text-gray-900">
                {latestInspection.repair_estimate_low ? formatXAF(latestInspection.repair_estimate_low) : 'Non indique'}
              </p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Reparations max.</p>
              <p className="mt-1 font-semibold text-gray-900">
                {latestInspection.repair_estimate_high ? formatXAF(latestInspection.repair_estimate_high) : 'Non indique'}
              </p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs text-gray-500">Rapports</p>
              <p className="mt-1 font-semibold text-gray-900">{listing.inspections?.length ?? 0}</p>
            </div>
          </div>

          {latestInspection.notes && (
            <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
              <p className="text-xs font-medium text-gray-500">Notes</p>
              <p className="mt-1 text-sm leading-relaxed text-gray-700">{latestInspection.notes}</p>
            </div>
          )}
        </div>
      )}

      {/* Documents */}
      {listing.documents && listing.documents.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Documents ({listing.documents.length})</h2>
          <div className="space-y-2">
            {listing.documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                <div>
                  <span className="font-medium text-gray-800">{doc.filename}</span>
                  <span className="ml-2 text-gray-400 text-xs">{doc.doc_type.replace(/_/g, ' ')}</span>
                  {doc.verified && (
                    <span className="ml-2 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">
                      Revu
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {canOpenDocuments
                    ? <SignedUrlButton docId={doc.id} />
                    : <span className="text-xs text-gray-400">Réservé aux personnes assignées</span>}
                  {/* documents.verified existed since migration 003 with nothing
                      to write it, so the policy's "Documents Checked" label could
                      never be earned. */}
                  {canOpenDocuments && !doc.verified && (
                    <form method="POST" action={`/api/admin/documents/${doc.id}/verify`}>
                      <button
                        type="submit"
                        className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                      >
                        Marquer revu
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <SellerAgreementCard
        listingId={listing.id}
        sellerName={listing.seller?.full_name ?? ''}
        agreement={agreement}
        standardFee={standardFeePercent(listing.seller?.role)}
        canChangeFee={isAdminRole(user.role)}
        open={!closed}
      />

      {listing.status === 'published' && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-gray-900">Disponibilité</h2>
            <p className={`mt-1 text-sm ${needsAvailabilityCheck(listing) ? 'font-medium text-amber-700' : 'text-gray-600'}`}>
              {listing.availability_confirmed_at
                ? `Confirmée le ${new Date(listing.availability_confirmed_at).toLocaleDateString('fr-FR')}`
                : 'Jamais confirmée'}
              {needsAvailabilityCheck(listing) && '. Appelez le vendeur.'}
            </p>
          </div>
          <form method="POST" action={`/api/admin/listings/${listing.id}/availability`}>
            <button type="submit" className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
              Toujours disponible
            </button>
          </form>
        </div>
      )}

      {/* Action buttons */}
      <div className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Actions</h2>
        {!closed && missing.length > 0 && (
          <p className="mb-4 text-sm text-amber-700">
            Publication impossible pour l&apos;instant : {missing.map((m) => BLOCKER_LABELS[m]).join(' ; ')}.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {listing.status === 'draft' && isAdminRole(user.role) && (
            <StatusActionButton
              listingId={listing.id}
              targetStatus="ownership_submitted"
              label="Envoyer en vérification"
              className="bg-[#1a3a6b] text-white hover:bg-[#132a4d]"
            />
          )}
          {(listing.status === 'ownership_submitted' || (lateOwnershipCheck && isAdminRole(user.role))) && (
            <StatusActionButton
              listingId={listing.id}
              targetStatus="ownership_verified"
              label="Valider la propriété"
              className="bg-[#3d9e3d] text-white hover:bg-[#2d8a2d]"
            />
          )}
          {listing.status === 'ownership_verified' && (
            <StatusActionButton
              listingId={listing.id}
              targetStatus="inspection_scheduled"
              label="Programmer l'inspection"
              className="bg-purple-600 text-white hover:bg-purple-700"
            />
          )}
          {['inspected', 'pricing_review'].includes(listing.status) && missing.length === 0 && isAdminRole(user.role) && (
            <PublishButton listingId={listing.id} />
          )}
          {/* A vehicle that has sold has to leave the browse results. Until
              now nothing could move a listing out of "published" at all. */}
          {listing.status === 'published' && isAdminRole(user.role) && (
            <StatusActionButton
              listingId={listing.id}
              targetStatus="sold"
              label="Marquer comme vendu"
              className="bg-[#1a3a6b] text-white hover:bg-[#132a4d]"
            />
          )}
          {listing.status !== 'sold' && listing.status !== 'withdrawn' && isAdminRole(user.role) && (
            <StatusActionButton
              listingId={listing.id}
              targetStatus="withdrawn"
              label="Retirer l'annonce"
              className="border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Small client components for actions
function SignedUrlButton({ docId }: { docId: string }) {
  return (
    <a
      href={`/api/files/signed-url?doc=${docId}`}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs text-[#1a3a6b] hover:text-[#3d9e3d]"
    >
      Télécharger
    </a>
  );
}

function StatusActionButton({
  listingId,
  targetStatus,
  label,
  className,
}: {
  listingId: string;
  targetStatus: string;
  label: string;
  className: string;
}) {
  return (
    <form method="POST" action={`/api/admin/listings/${listingId}/publish`}>
      <input type="hidden" name="status" value={targetStatus} />
      <button type="submit" className={`text-sm font-semibold px-4 py-2 rounded-lg ${className}`}>
        {label}
      </button>
    </form>
  );
}

function PublishButton({ listingId }: { listingId: string }) {
  return (
    <form method="POST" action={`/api/admin/listings/${listingId}/publish`}>
      <button type="submit" className="text-sm font-semibold px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700">
        Publier l&apos;annonce
      </button>
    </form>
  );
}
