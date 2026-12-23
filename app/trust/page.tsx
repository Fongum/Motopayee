import type { Metadata } from 'next';
import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';

export const metadata: Metadata = {
  title: 'Confiance et vérification',
  description:
    'Comprendre les labels MotoPayee: annonce revue, vendeur vérifié, documents contrôlés, inspection, financement éligible et location vérifiée.',
};

const labels = [
  {
    name: 'MotoPayee revu',
    means: 'MotoPayee a revu les informations de base avant publication: contact, prix, ville, photos et cohérence générale.',
    limits: 'Cela ne veut pas dire que les documents, le vendeur ou l’état mécanique sont vérifiés.',
  },
  {
    name: 'Vendeur vérifié',
    means: 'MotoPayee a confirme le profil vendeur, son contact ou son identite professionnelle quand disponible.',
    limits: 'Cela ne prouve pas automatiquement la propriété du véhicule ni son état.',
  },
  {
    name: 'Documents revus',
    means: 'MotoPayee a revu les documents disponibles et vérifié que les détails correspondent raisonnablement à l’annonce.',
    limits: 'Cela ne remplace pas les procédures légales de transfert ou les contrôles administratifs officiels.',
  },
  {
    name: 'Inspecté',
    means: 'Un agent MotoPayee a inspecté le véhicule et préparé un résumé de condition avec les points visibles.',
    limits: 'Cela réduit le risque, mais ne garantit pas l’absence de problème caché ou de panne future.',
  },
  {
    name: 'Éligible au financement',
    means: 'Le véhicule peut être orienté vers des partenaires financiers parce que son dossier semble exploitable.',
    limits: 'MotoPayee n’est pas le prêteur et l’approbation finale dépend toujours du partenaire financier.',
  },
  {
    name: 'Location vérifiée',
    means: 'MotoPayee a revu le propriétaire, le véhicule, le tarif, la caution, les photos et les conditions de location.',
    limits: 'Cela ne garantit pas le comportement du locataire ni ne signifie que MotoPayee conserve toujours la caution.',
  },
  {
    name: 'Concessionnaire de confiance',
    means: 'Le concessionnaire participe au programme MotoPayee et accepte les standards de qualité, de suivi et de transparence.',
    limits: 'Cela ne veut pas dire que chaque véhicule du dealer est inspecté ou éligible au financement.',
  },
];

const avoidClaims = [
  'Tous les véhicules sont vérifiés.',
  'Tous les véhicules sont inspectés.',
  'Le financement est garanti.',
  'MotoPayee garantit la transaction.',
  'Aucun risque.',
];

export default function TrustPage() {
  return (
    <>
      <Navbar />
      <main className="bg-white">
        <section className="bg-brand-navy-dark px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-5 inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
              Confiance MotoPayee
            </div>
            <h1 className="max-w-4xl text-4xl font-semibold leading-[1.08] text-white sm:text-5xl">
              Les labels de confiance doivent dire exactement ce qui a été vérifié.
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-slate-300/80">
              MotoPayee aide à réduire le risque en rendant les informations, les documents, les inspections et les statuts de financement plus clairs. Nous ne promettons pas que chaque annonce est vérifiée ou inspectée.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/listings" className="inline-flex items-center justify-center rounded-lg bg-brand-green px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-green-dark">
                Voir les annonces
              </Link>
              <Link href="/inspection" className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/15">
                Demander une inspection
              </Link>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-8 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-green">Labels</span>
              <h2 className="mt-2 text-3xl font-semibold text-brand-navy">Ce que chaque label signifie.</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {labels.map((label) => (
                <article key={label.name} className="rounded-lg border border-slate-200 bg-slate-50 p-6">
                  <h3 className="text-lg font-bold text-brand-navy">{label.name}</h3>
                  <div className="mt-4 grid gap-4 text-sm leading-6 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-slate-900">Ce que cela veut dire</p>
                      <p className="mt-1 text-slate-600">{label.means}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">Ce que cela ne veut pas dire</p>
                      <p className="mt-1 text-slate-600">{label.limits}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-slate-50 px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-8 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-2xl font-semibold text-brand-navy">Pour les acheteurs</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Comparez les annonces selon leur niveau de confiance. Si un véhicule vous intéresse mais n’est pas inspecté, demandez une inspection MotoPayee avant de payer ou de vous engager.
              </p>
              <Link href="/inspection" className="mt-5 inline-flex rounded-lg bg-brand-navy px-5 py-3 text-sm font-semibold text-white hover:bg-brand-navy-dark">
                Voir l’offre inspection
              </Link>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-2xl font-semibold text-brand-navy">Pour les vendeurs</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Une annonce gratuite peut être publiée après revue de base. Les documents, la vérification vendeur et l’inspection peuvent ensuite renforcer la confiance et aider les acheteurs sérieux à avancer.
              </p>
              <Link href="/sell" className="mt-5 inline-flex rounded-lg bg-brand-green px-5 py-3 text-sm font-semibold text-white hover:bg-brand-green-dark">
                Vendre un véhicule
              </Link>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl rounded-xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-2xl font-semibold text-amber-950">Ce que MotoPayee évite de promettre</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {avoidClaims.map((claim) => (
                <div key={claim} className="rounded-lg border border-amber-200 bg-white px-4 py-3 text-sm font-semibold text-amber-900">
                  {claim}
                </div>
              ))}
            </div>
            <p className="mt-5 text-sm leading-6 text-amber-900">
              La confiance vient de labels honnêtes, d’un suivi clair et d’une communication transparente entre MotoPayee, vendeurs, acheteurs, loueurs et partenaires financiers.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
