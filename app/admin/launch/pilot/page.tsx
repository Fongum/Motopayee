import Link from 'next/link';
import { supabaseAdmin } from '@/lib/auth/server';
import { requireAdminPage } from '@/lib/auth/admin-access';
import { PILOT_CITIES, pilotTable, type PilotStage } from '@/lib/deals';
import { formatXAF } from '@/lib/format';
import { reportError } from '@/lib/error-reporting';

const CITY_LABELS = { buea: 'Buea', douala: 'Douala', other: 'Autres villes', unknown: 'Ville inconnue' } as const;
const STAGE_LABELS: Record<PilotStage, string> = {
  sellers_reached: 'Vendeurs contactés',
  sellers_agreed: 'Vendeurs ayant accepté',
  cars_published: 'Véhicules publiés',
  buyers: 'Acheteurs',
  buyers_qualified: 'Acheteurs sérieux',
  introductions: 'Véhicules présentés à un acheteur',
  viewings_kept: 'Visites faites',
  sales: 'Ventes',
  sales_ours: 'Ventes à nos acheteurs',
  fees_due: 'Commissions dues',
  fees_collected: 'Commissions reçues',
};

/** A real date typed in the address, or nothing. */
function parseDay(value: string | undefined): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : undefined;
}

export default async function PilotPage(props: { searchParams: Promise<{ since?: string }> }) {
  await requireAdminPage('launch');
  const since = parseDay((await props.searchParams).since);
  const { data, error } = await supabaseAdmin.rpc('pilot_funnel', since ? { p_since: since } : {});
  if (error) {
    // Zeros would read as "nothing happened".
    reportError(error, { source: 'query', route: 'admin/launch/pilot' });
    throw error;
  }
  const table = pilotTable(data ?? []);
  const share = (part: PilotStage, whole: PilotStage) =>
    table[whole].total > 0 ? `${Math.round((table[part].total / table[whole].total) * 100)} %` : 'pas encore de données';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pilote</h1>
          <p className="mt-1 text-sm text-gray-600">De la prise de contact à la commission reçue, par ville.</p>
        </div>
        <form className="flex items-end gap-2">
          <label className="text-sm text-gray-700">Depuis le
            <input type="date" name="since" defaultValue={since} className="mt-1 block rounded-lg border border-gray-300 bg-white px-3 py-2 text-base sm:text-sm" />
          </label>
          <button type="submit" className="rounded-lg bg-[#1a3a6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132a4d]">Afficher</button>
          {since && <Link href="/admin/launch/pilot" className="px-2 py-2 text-sm text-[#1a3a6b]">Tout</Link>}
        </form>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        {[
          ['Vendeurs qui acceptent, parmi ceux contactés', share('sellers_agreed', 'sellers_reached')],
          ['Commissions reçues, parmi celles dues', share('fees_collected', 'fees_due')],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-gray-200 bg-white p-5">
            <dt className="text-sm text-gray-600">{label}</dt>
            <dd className="mt-1 text-xl font-semibold text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white" tabIndex={0} role="region" aria-label="Étapes du pilote par ville">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-700">
            <tr>
              <th scope="col" className="px-4 py-3 text-left font-medium">Étape</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Total</th>
              {PILOT_CITIES.map((city) => <th key={city} scope="col" className="px-4 py-3 text-right font-medium">{CITY_LABELS[city]}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(Object.keys(STAGE_LABELS) as PilotStage[]).map((stage) => (
              <tr key={stage}>
                <th scope="row" className="px-4 py-3 text-left font-normal text-gray-800">{STAGE_LABELS[stage]}</th>
                {(['total', ...PILOT_CITIES] as const).map((city) => (
                  <td key={city} className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${city === 'total' ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                    {stage.startsWith('fees_') ? formatXAF(table[stage][city], 'fr') : table[stage][city].toLocaleString('fr-FR')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-gray-600">
        Un acheteur est « sérieux » quand son lead est qualifié ou qu&apos;un véhicule lui a été présenté. Les dépenses ne sont pas suivies ici.
      </p>
    </div>
  );
}
