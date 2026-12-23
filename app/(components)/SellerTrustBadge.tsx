import StarRating from './StarRating';

interface Props {
  isVerified: boolean;
  avgRating: number | null;
  totalReviews: number;
}

export default function SellerTrustBadge({ isVerified, avgRating, totalReviews }: Props) {
  // A rating signal, not a trust label: it is not one of the labels in
  // docs/trust-verification-policy.md and MotoPayee checks nothing to award
  // it. It used to read "Vendeur de confiance", which sat next to the policy's
  // "Concessionnaire de confiance" and claimed more than reviews can show.
  const isWellRated = isVerified && (avgRating ?? 0) >= 4.0 && totalReviews >= 5;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* "Vendeur vérifié" is shown by ListingTrustBadges / HireTrustBadges next
          to this; repeating it here put the same claim on the page twice. */}
      {(avgRating ?? 0) > 0 && (
        <StarRating rating={avgRating ?? 0} count={totalReviews} />
      )}
      {isWellRated && (
        <span
          title={`Note moyenne de ${(avgRating ?? 0).toFixed(1)}/5 sur ${totalReviews} avis d'acheteurs.`}
          className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200"
        >
          Bien noté
        </span>
      )}
    </div>
  );
}
