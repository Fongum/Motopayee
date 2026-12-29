import Link from 'next/link';
import { supabaseAdmin } from '@/lib/auth/server';
import { LOST_LABELS, TIMING_LABELS, VIEWING_LABELS, matchReasons, toCameroonInput, type BuyerRequest } from '@/lib/deals';
import { formatXAF } from '@/lib/format';
import { reportError } from '@/lib/error-reporting';

const FIELD = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base sm:text-sm';
const PRIMARY = 'rounded-lg bg-[#1a3a6b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132a4d]';

type Vehicle = { make: string; model: string; year: number };
type Car = { id: string; asking_price: number; city: string | null; availability_confirmed_at: string | null; vehicle: Vehicle | null };
type Introduction = {
  id: string; listing_id: string; created_at: string; viewing_at: string | null;
  viewing_result: keyof typeof VIEWING_LABELS | null; lost_reason: keyof typeof LOST_LABELS | null; notes: string | null;
  listing: { status: string; vehicle: Vehicle | null } | null;
};

const carName = (v: Vehicle | null | undefined) => (v ? `${v.year} ${v.make} ${v.model}` : 'Véhicule');
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'Africa/Douala' }) : 'jamais');

function Options({ labels }: { labels: Record<string, string> }) {
  return <>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</>;
}

/** Published cars of the makes asked for; the exact fit is decided by matchReasons. */
async function carsForSale(requests: BuyerRequest[]): Promise<Car[]> {
  // Only letters, digits, spaces and hyphens: % and _ are wildcards here.
  const makes = [...new Set(requests.map((r) => r.make?.replace(/[^\p{L}\p{N} -]/gu, '').trim()).filter(Boolean))];
  const found = await Promise.all(makes.map((make) => supabaseAdmin
    .from('listings')
    .select('id, asking_price, city, availability_confirmed_at, vehicle:vehicles!inner(make, model, year)')
    .eq('status', 'published')
    .ilike('vehicle.make', make as string)
    .order('published_at', { ascending: false })
    .limit(200)));
  return found.flatMap(({ data, error }) => {
    if (error) throw error;
    return data as unknown as Car[];
  });
}

/** Everything between a buyer's request and a sale, on the buyer's page. */
export default async function BuyerDeals({ leadId }: { leadId: string }) {
  const [requestRows, introductionRows] = await Promise.all([
    supabaseAdmin.from('buyer_requests').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }).limit(50),
    supabaseAdmin.from('buyer_introductions')
      .select('id, listing_id, created_at, viewing_at, viewing_result, lost_reason, notes, listing:listings(status, vehicle:vehicles(make, model, year))')
      .eq('lead_id', leadId).order('created_at', { ascending: false }).limit(100),
  ]);
  const failure = requestRows.error ?? introductionRows.error;
  if (failure) {
    reportError(failure, { source: 'query', route: 'admin/leads/[id] deals' });
    throw failure;
  }
  const requests = requestRows.data as unknown as BuyerRequest[];
  const introductions = introductionRows.data as unknown as Introduction[];
  const shown = new Set(introductions.map((i) => i.listing_id));
  const cars = (await carsForSale(requests)).filter((car) => !shown.has(car.id));

  return (
    <>
      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-bold text-gray-900">Véhicules recherchés</h2>
        {requests.map((request) => {
          const matches = cars.flatMap((car) => {
            const reasons = matchReasons(request, car);
            return reasons ? [{ car, reasons }] : [];
          });
          return (
            <div key={request.id} className="mt-4 border-t border-gray-100 pt-4 first-of-type:border-0 first-of-type:pt-0">
              <p className="break-words text-sm font-medium text-gray-900">{request.details}</p>
              <p className="mt-1 text-xs text-gray-500">
                Demandé le {day(request.created_at)}
                {request.budget_max_xaf ? ` · max ${formatXAF(Number(request.budget_max_xaf), 'fr')}` : ' · budget non précisé'}
                {request.timing && ` · ${TIMING_LABELS[request.timing]}`}
                {request.financing && ' · souhaite un financement'}
              </p>
              <details className="mt-2" open={!request.make}>
                <summary className="cursor-pointer py-2 text-sm font-medium text-[#1a3a6b]">Compléter la demande</summary>
                <RequestForm leadId={leadId} request={request} />
              </details>
              {request.make && (matches.length === 0
                ? <p className="mt-2 text-sm text-gray-600">Aucun autre véhicule publié ne correspond.</p>
                : (
                  <ul className="mt-2 divide-y divide-gray-100">
                    {matches.slice(0, 20).map(({ car, reasons }) => (
                      <li key={car.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <Link href={`/admin/listings/${car.id}`} className="text-sm font-medium text-[#1a3a6b] hover:underline">
                            {carName(car.vehicle)}, {formatXAF(Number(car.asking_price), 'fr')}
                          </Link>
                          <p className="text-xs text-gray-500">
                            Correspond : {reasons.join(', ')}. Disponibilité confirmée : {day(car.availability_confirmed_at)}
                          </p>
                        </div>
                        <form method="POST" action={`/api/admin/leads/${leadId}/introductions`}>
                          <input type="hidden" name="listing_id" value={car.id} />
                          <button type="submit" className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50">
                            Noter comme présenté
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                ))}
            </div>
          );
        })}
        <details className="mt-4 border-t border-gray-100 pt-2" open={requests.length === 0}>
          <summary className="cursor-pointer py-2 text-sm font-medium text-[#1a3a6b]">Ajouter une demande</summary>
          <RequestForm leadId={leadId} />
        </details>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-bold text-gray-900">Véhicules présentés</h2>
        {introductions.length === 0 && <p className="mt-2 text-sm text-gray-600">Aucun véhicule présenté pour l&apos;instant.</p>}
        {introductions.map((i) => (
          <div key={i.id} className="mt-4 border-t border-gray-100 pt-4 first-of-type:border-0 first-of-type:pt-0">
            <p className="text-sm">
              <Link href={`/admin/listings/${i.listing_id}`} className="font-medium text-[#1a3a6b] hover:underline">{carName(i.listing?.vehicle)}</Link>
              <span className="text-gray-500"> · présenté le {day(i.created_at)}{i.listing?.status === 'sold' && ' · vendu'}</span>
            </p>
            <form method="POST" action={`/api/admin/introductions/${i.id}`} className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-gray-700">Date de la visite
                <input type="datetime-local" name="viewing_at" defaultValue={toCameroonInput(i.viewing_at)} className={FIELD} />
              </label>
              <label className="text-sm text-gray-700">Résultat de la visite
                <select name="viewing_result" defaultValue={i.viewing_result ?? ''} className={FIELD}>
                  <option value="">Pas encore</option><Options labels={VIEWING_LABELS} />
                </select>
              </label>
              <label className="text-sm text-gray-700">Raison si perdu
                <select name="lost_reason" defaultValue={i.lost_reason ?? ''} className={FIELD}>
                  <option value="">Toujours intéressé</option><Options labels={LOST_LABELS} />
                </select>
              </label>
              <label className="text-sm text-gray-700">Note
                <input name="notes" maxLength={500} defaultValue={i.notes ?? ''} className={FIELD} />
              </label>
              <button type="submit" className={`${PRIMARY} justify-self-start`}>Enregistrer la visite</button>
            </form>
          </div>
        ))}
      </section>
    </>
  );
}

function RequestForm({ leadId, request }: { leadId: string; request?: BuyerRequest }) {
  return (
    <form method="POST" action={`/api/admin/leads/${leadId}/requests`} className="mt-2 grid gap-3 sm:grid-cols-2">
      {request && <input type="hidden" name="request_id" value={request.id} />}
      <label className="text-sm text-gray-700 sm:col-span-2">Demande de l&apos;acheteur
        <input name="details" required minLength={2} maxLength={300} defaultValue={request?.details} className={FIELD} />
      </label>
      <label className="text-sm text-gray-700">Marque
        <input name="make" maxLength={60} defaultValue={request?.make ?? ''} className={FIELD} />
      </label>
      <label className="text-sm text-gray-700">Modèle
        <input name="model" maxLength={60} defaultValue={request?.model ?? ''} className={FIELD} />
      </label>
      <label className="text-sm text-gray-700">Année min.
        <input type="number" name="year_min" min={1960} max={new Date().getFullYear() + 1} defaultValue={request?.year_min ?? ''} className={FIELD} />
      </label>
      <label className="text-sm text-gray-700">Année max.
        <input type="number" name="year_max" min={1960} max={new Date().getFullYear() + 1} defaultValue={request?.year_max ?? ''} className={FIELD} />
      </label>
      <label className="text-sm text-gray-700">Budget max. (FCFA)
        <input type="number" name="budget_max_xaf" min={1} step={1} defaultValue={request?.budget_max_xaf ?? ''} className={FIELD} />
      </label>
      <label className="text-sm text-gray-700">Ville
        <input name="city" maxLength={80} defaultValue={request?.city ?? ''} className={FIELD} />
      </label>
      <label className="text-sm text-gray-700">Délai d&apos;achat
        <select name="timing" defaultValue={request?.timing ?? ''} className={FIELD}>
          <option value="">Non précisé</option><Options labels={TIMING_LABELS} />
        </select>
      </label>
      <button type="submit" className={`${PRIMARY} self-end justify-self-start`}>Enregistrer la demande</button>
    </form>
  );
}
