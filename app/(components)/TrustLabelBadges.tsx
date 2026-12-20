import type { HireListing, Listing } from '@/lib/types';

type TrustBadge = {
  label: string;
  title: string;
  className: string;
};

const BASE_BADGE = 'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium';

function Badge({ badge }: { badge: TrustBadge }) {
  return (
    <span title={badge.title} className={`${BASE_BADGE} ${badge.className}`}>
      <svg className="h-3 w-3 shrink-0 text-brand-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
      {badge.label}
    </span>
  );
}

export function getListingTrustBadges(listing: Listing): TrustBadge[] {
  const badges: TrustBadge[] = [];

  // Requires the status, rather than asserting the claim when it is absent.
  // Every caller selects it today, but a trust label defaulting to true on
  // missing data is the wrong way round: no evidence should mean no badge.
  if (listing.status === 'published') {
    badges.push({
      label: 'MotoPayee revu',
      title: 'MotoPayee a revu les informations de base avant publication.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.seller?.is_verified) {
    badges.push({
      label: 'Vendeur vérifié',
      title: 'MotoPayee a vérifié le profil ou les informations du vendeur.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  // Earned per listing, not implied by publication: the policy's meaning is
  // "MotoPayee has reviewed available ownership or vehicle documents", so it
  // requires a document that staff actually marked as reviewed.
  if (listing.documents?.some((doc) => doc.verified)) {
    badges.push({
      label: 'Documents revus',
      title: 'MotoPayee a revu les documents de propriété ou du véhicule disponibles.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.vehicle?.condition_grade) {
    badges.push({
      label: 'Inspecté',
      title: 'MotoPayee a inspecté le véhicule et attribue un grade de condition.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.financeable) {
    badges.push({
      label: 'Éligible au financement',
      title: 'Ce véhicule peut être soumis aux partenaires de financement. Approbation finale par le partenaire.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  return badges;
}

export function getHireTrustBadges(listing: HireListing): TrustBadge[] {
  const badges: TrustBadge[] = [];

  // Same: no status, no claim.
  if (listing.status === 'published') {
    badges.push({
      label: 'Location vérifiée',
      title: 'MotoPayee a revu le véhicule, le propriétaire, les tarifs, la caution et les conditions avant publication.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.owner?.is_verified) {
    badges.push({
      label: 'Propriétaire vérifié',
      title: 'MotoPayee a vérifié le profil ou les informations du propriétaire.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.insurance_included) {
    badges.push({
      label: 'Assurance indiquée',
      title: 'Le propriétaire indique une assurance incluse pour cette location.',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  return badges;
}

export function ListingTrustBadges({ listing, compact = false }: { listing: Listing; compact?: boolean }) {
  const badges = getListingTrustBadges(listing);
  if (badges.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-1.5 ${compact ? '' : 'mt-2'}`}>
      {badges.map((badge) => (
        <Badge key={badge.label} badge={badge} />
      ))}
    </div>
  );
}

export function HireTrustBadges({ listing, compact = false }: { listing: HireListing; compact?: boolean }) {
  const badges = getHireTrustBadges(listing);
  if (badges.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-1.5 ${compact ? '' : 'mt-2'}`}>
      {badges.map((badge) => (
        <Badge key={badge.label} badge={badge} />
      ))}
    </div>
  );
}
