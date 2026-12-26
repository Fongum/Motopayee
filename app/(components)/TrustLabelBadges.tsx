import { useTranslations } from 'next-intl';
import type { HireListing, Listing } from '@/lib/types';
import { TRUSTED_DEALER_LABEL, TRUSTED_DEALER_TITLE, isProgramDealer } from '@/lib/dealer-program';

type TrustBadge = {
  id: 'reviewed' | 'verifiedSeller' | 'documentsReviewed' | 'inspected' | 'financeable' | 'verifiedRental' | 'verifiedOwner' | 'insuranceStated';
  className: string;
};

const BASE_BADGE = 'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium';

function Badge({ badge }: { badge: TrustBadge }) {
  const t = useTranslations('TrustBadges');
  return (
    <span title={t(`${badge.id}Title`)} className={`${BASE_BADGE} ${badge.className}`}>
      <svg className="h-3 w-3 shrink-0 text-brand-green" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
      {t(badge.id)}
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
      id: 'reviewed',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.seller?.is_verified) {
    badges.push({
      id: 'verifiedSeller',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  // Granted only through the dealer program checklist (/admin/dealers), and
  // the dealers table refuses verified=true while any of the policy's seven
  // requirements is missing. Having the dealer role is not enough.
  if (isProgramDealer(listing.seller)) {
    badges.push({
      label: TRUSTED_DEALER_LABEL,
      title: TRUSTED_DEALER_TITLE,
      className: 'border-teal-200 bg-teal-50 text-teal-700',
    });
  }

  // Earned per listing, not implied by publication: the policy's meaning is
  // "MotoPayee has reviewed available ownership or vehicle documents", so it
  // requires a document that staff actually marked as reviewed.
  if (listing.documents?.some((doc) => doc.verified)) {
    badges.push({
      id: 'documentsReviewed',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.vehicle?.condition_grade) {
    badges.push({
      id: 'inspected',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.financeable) {
    badges.push({
      id: 'financeable',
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
      id: 'verifiedRental',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.owner?.is_verified) {
    badges.push({
      id: 'verifiedOwner',
      className: 'border-slate-200 bg-white text-slate-700',
    });
  }

  if (listing.insurance_included) {
    badges.push({
      id: 'insuranceStated',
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
        <Badge key={badge.id} badge={badge} />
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
        <Badge key={badge.id} badge={badge} />
      ))}
    </div>
  );
}
