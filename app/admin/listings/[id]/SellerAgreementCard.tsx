import type { SellerAgreement } from '@/lib/seller-agreements';
import { todayInCameroon } from '@/lib/seller-agreements';

const FIELD = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base sm:text-sm';

/** What the seller accepted, and the form staff use to record it. */
export default function SellerAgreementCard({ listingId, sellerName, agreement, standardFee, canChangeFee, open }: {
  listingId: string;
  sellerName: string;
  agreement: SellerAgreement | null;
  standardFee: number;
  canChangeFee: boolean;
  /** False once the listing is sold or withdrawn. */
  open: boolean;
}) {
  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-6">
      <h2 className="font-semibold text-gray-900">Accord du vendeur</h2>
      {agreement ? (
        <dl className="mt-3 text-sm">
          {[
            ['Accepté par', `${agreement.agreed_by_name} (${agreement.signer_capacity === 'owner' ? 'propriétaire' : 'personne autorisée'})`],
            ['Date', new Date(`${agreement.agreed_on}T12:00:00Z`).toLocaleDateString('fr-FR')],
            ['Commission', `${Number(agreement.fee_percent).toLocaleString('fr-FR')} % du prix final`],
            ['Description et photos', agreement.text_allowed && agreement.photos_allowed ? 'Autorisées' : 'Non autorisées'],
            ['Preuve', `${agreement.proof_type === 'whatsapp' ? 'WhatsApp' : 'Formulaire signé'} : ${agreement.proof_reference}`],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-gray-50 py-1">
              <dt className="shrink-0 text-gray-500">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium text-gray-800">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-sm text-gray-600">Aucun accord enregistré. L&apos;annonce ne peut pas être publiée.</p>
      )}

      {open && (
        <details className="mt-4" open={!agreement}>
          <summary className="cursor-pointer py-2 text-sm font-medium text-[#1a3a6b]">
            {agreement ? 'Enregistrer un nouvel accord' : 'Enregistrer l’accord'}
          </summary>
          <form method="POST" action={`/api/admin/listings/${listingId}/agreement`} className="mt-3 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-gray-700">
              Nom de la personne qui accepte
              <input name="agreed_by_name" required minLength={2} maxLength={120} defaultValue={sellerName} className={FIELD} />
            </label>
            <label className="text-sm text-gray-700">
              Cette personne est
              <select name="signer_capacity" required defaultValue="" className={FIELD}>
                <option value="" disabled>Choisir</option>
                <option value="owner">Le propriétaire</option>
                <option value="authorised">Autorisée par le propriétaire</option>
              </select>
            </label>
            <label className="text-sm text-gray-700">
              Date de l&apos;accord
              <input type="date" name="agreed_on" required max={todayInCameroon()} defaultValue={todayInCameroon()} className={FIELD} />
            </label>
            <label className="text-sm text-gray-700">
              Commission (% du prix final)
              <input
                type="number" name="fee_percent" required min={0} max={10} step={0.01}
                defaultValue={standardFee} readOnly={!canChangeFee}
                className={`${FIELD} ${canChangeFee ? '' : 'bg-gray-50 text-gray-500'}`}
              />
              {!canChangeFee && <span className="mt-1 block text-xs text-gray-500">Seul un administrateur peut changer ce taux.</span>}
            </label>
            <label className="text-sm text-gray-700">
              Preuve
              <select name="proof_type" required defaultValue="" className={FIELD}>
                <option value="" disabled>Choisir</option>
                <option value="whatsapp">Message WhatsApp</option>
                <option value="signed_form">Formulaire signé</option>
              </select>
            </label>
            <label className="text-sm text-gray-700">
              Où trouver la preuve
              <input name="proof_reference" required minLength={3} maxLength={300} placeholder="Numéro et heure du message, ou n° du formulaire" className={FIELD} />
            </label>
            <div className="space-y-2 text-sm text-gray-700 sm:col-span-2">
              <label className="flex items-start gap-2"><input type="checkbox" name="text_allowed" required className="mt-1" /> Le vendeur autorise la publication de la description</label>
              <label className="flex items-start gap-2"><input type="checkbox" name="photos_allowed" required className="mt-1" /> Le vendeur autorise la publication des photos</label>
            </div>
            <button type="submit" className="justify-self-start rounded-lg bg-[#1a3a6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132a4d]">
              Enregistrer
            </button>
          </form>
        </details>
      )}
    </section>
  );
}
