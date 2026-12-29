import Link from 'next/link';
import { supabaseAdmin } from '@/lib/auth/server';
import { formatXAF } from '@/lib/format';
import { reportError } from '@/lib/error-reporting';
import { todayInCameroon } from '@/lib/seller-agreements';

const FIELD = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base sm:text-sm';
const PRIMARY = 'justify-self-start rounded-lg bg-[#1a3a6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132a4d]';

/** Record the sale of a published vehicle, then the success fee received. */
export default async function SaleCard({ listingId, status, feePercent }: { listingId: string; status: string; feePercent: number | null }) {
  const [buyers, sold] = await Promise.all([
    supabaseAdmin.from('buyer_introductions').select('id, created_at, lead_id, lead:launch_leads(name)')
      .eq('listing_id', listingId).order('created_at', { ascending: false }).limit(200),
    supabaseAdmin.from('vehicle_sales').select('*').eq('listing_id', listingId).maybeSingle(),
  ]);
  const failure = buyers.error ?? sold.error;
  if (failure) {
    reportError(failure, { source: 'query', route: 'admin/listings/[id] sale' });
    throw failure;
  }
  const introductions = (buyers.data ?? []) as unknown as { id: string; created_at: string; lead_id: string; lead: { name: string } | null }[];
  const sale = sold.data;
  const buyer = introductions.find((i) => i.id === sale?.introduction_id);

  if (sale) {
    const due = Number(sale.fee_due_xaf);
    return (
      <section className="bg-white border border-gray-200 rounded-2xl p-6">
        <h2 className="font-semibold text-gray-900">Vente</h2>
        <dl className="mt-3 text-sm">
          {[
            ['Prix final', formatXAF(Number(sale.final_price_xaf), 'fr')],
            ['Date', new Date(`${sale.sold_on}T12:00:00Z`).toLocaleDateString('fr-FR')],
            ['Acheteur', sale.introduction_id ? `Présenté par MotoPayee${buyer?.lead ? ` : ${buyer.lead.name}` : ''}` : 'Trouvé par le vendeur'],
            ['Commission due', `${formatXAF(due, 'fr')} (${Number(sale.fee_percent).toLocaleString('fr-FR')} %)`],
            ['Commission reçue', formatXAF(Number(sale.fee_collected_xaf), 'fr')],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-gray-50 py-1">
              <dt className="shrink-0 text-gray-500">{label}</dt>
              <dd className="min-w-0 break-words text-right font-medium text-gray-800">{value}</dd>
            </div>
          ))}
        </dl>
        {due > 0 && (
          <form method="POST" action={`/api/admin/sales/${sale.id}/fee`} className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-sm text-gray-700">Total reçu (FCFA)
              <input type="number" name="fee_collected_xaf" required min={0} max={due} step={1} defaultValue={Number(sale.fee_collected_xaf) || due} className={FIELD} />
            </label>
            <label className="text-sm text-gray-700">Reçu le
              <input type="date" name="fee_collected_on" max={todayInCameroon()} defaultValue={sale.fee_collected_on ?? todayInCameroon()} className={FIELD} />
            </label>
            <label className="text-sm text-gray-700">Note
              <input name="fee_note" maxLength={300} defaultValue={sale.fee_note ?? ''} placeholder="Reçu n°, mode de paiement" className={FIELD} />
            </label>
            <button type="submit" className={PRIMARY}>Enregistrer la commission</button>
          </form>
        )}
      </section>
    );
  }

  if (status !== 'published') return null;
  return (
    <section className="bg-white border border-gray-200 rounded-2xl p-6">
      <h2 className="font-semibold text-gray-900">Enregistrer la vente</h2>
      <p className="mt-1 text-sm text-gray-600">
        Le véhicule quittera le site.
        {feePercent !== null && ` La commission de ${feePercent.toLocaleString('fr-FR')} % s’applique seulement si l’acheteur a été présenté par MotoPayee.`}
      </p>
      {introductions.length > 0 && (
        <p className="mt-2 text-sm text-gray-600">
          Acheteurs présentés : {introductions.map((i, n) => (
            <span key={i.id}>{n > 0 && ', '}<Link href={`/admin/leads/${i.lead_id}`} className="text-[#1a3a6b] hover:underline">{i.lead?.name ?? 'Acheteur'}</Link></span>
          ))}
        </p>
      )}
      <form method="POST" action={`/api/admin/listings/${listingId}/sale`} className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-sm text-gray-700">Prix final (FCFA)
          <input type="number" name="final_price_xaf" required min={1} step={1} className={FIELD} />
        </label>
        <label className="text-sm text-gray-700">Date de la vente
          <input type="date" name="sold_on" required max={todayInCameroon()} defaultValue={todayInCameroon()} className={FIELD} />
        </label>
        <label className="text-sm text-gray-700">Acheteur
          <select name="buyer" required defaultValue="" className={FIELD}>
            <option value="" disabled>Choisir</option>
            {introductions.map((i) => (
              <option key={i.id} value={i.id}>{i.lead?.name ?? 'Acheteur'}, présenté le {new Date(i.created_at).toLocaleDateString('fr-FR')}</option>
            ))}
            <option value="other">Trouvé par le vendeur</option>
          </select>
        </label>
        <button type="submit" className={PRIMARY}>Marquer comme vendu</button>
      </form>
    </section>
  );
}
