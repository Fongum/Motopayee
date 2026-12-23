import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import LeadCaptureForm from '../(components)/LeadCaptureForm';
import { campaignNameFromSearch, leadSourceFromSearch, type AcquisitionSearchParams } from '@/lib/campaigns';

const sellerBenefits = [
  'Annonce gratuite pendant le lancement',
  'Revue MotoPayee avant publication',
  'Visibilite aupres des acheteurs et dossiers finance',
  'Option inspection pour renforcer la confiance',
];

const trustLevels = [
  {
    label: 'MotoPayee revu',
    text: 'Votre annonce contient les informations de base, des photos utilisables, un prix et un contact joignable.',
  },
  {
    label: 'Vendeur vérifié',
    text: 'MotoPayee a vérifié votre profil vendeur ou votre contact professionnel.',
  },
  {
    label: 'Documents revus',
    text: 'Les documents disponibles ont été revus pour confirmer que le véhicule correspond à l’annonce.',
  },
  {
    label: 'Inspecté',
    text: 'Un agent MotoPayee a inspecté le véhicule et préparé un résumé de condition.',
  },
];

const processSteps = [
  { step: '1', label: 'Envoyez les détails', desc: 'Marque, modèle, année, ville, prix, photos et contact WhatsApp.' },
  { step: '2', label: 'MotoPayee revoit', desc: 'Nous vérifions que l’annonce est claire, complète et publiable.' },
  { step: '3', label: 'Choisissez le niveau confiance', desc: 'Ajoutez documents, vérification vendeur ou inspection si nécessaire.' },
  { step: '4', label: 'Recevez des demandes', desc: 'Les acheteurs passent par MotoPayee, surtout si le véhicule n’est pas encore vérifié.' },
];

export default async function SellPage(
  props: {
    searchParams?: Promise<AcquisitionSearchParams>;
  }
) {
  const searchParams = await props.searchParams;
  const campaignName = campaignNameFromSearch(searchParams, 'Sell page');
  const source = leadSourceFromSearch(searchParams);

  return (
    <>
      <Navbar />
      <main className="bg-white">
        <section className="bg-brand-navy-dark px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <div className="mb-5 inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
                Offre lancement
              </div>
              <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] text-white sm:text-5xl">
                Vendez votre véhicule gratuitement sur MotoPayee.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300/80">
                MotoPayee aide les vendeurs au Cameroun à publier des annonces claires, organiser la confiance autour du véhicule et toucher des acheteurs sérieux. Une annonce gratuite ne veut pas dire vérifiée: chaque label est affiché seulement quand il est merite.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register?role=seller_individual"
                  className="inline-flex items-center justify-center rounded-lg bg-brand-green px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-green-dark"
                >
                  Créer un compte vendeur
                </Link>
                <a
                  href="#seller-lead"
                  className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/15"
                >
                  Demander un rappel
                </a>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white p-6 shadow-panel shadow-black/20">
              <p className="text-sm font-bold uppercase tracking-wide text-brand-green">Ce qui est gratuit</p>
              <h2 className="mt-2 text-2xl font-semibold text-brand-navy">Publication de base</h2>
              <ul className="mt-6 space-y-3 text-sm text-slate-600">
                {sellerBenefits.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-green-50 text-xs font-bold text-brand-green">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
                Les inspections restent un service séparé. Le tarif de lancement commence autour de 15 000 XAF selon la ville, la distance et la profondeur de contrôle.
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-8 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-green">Confiance</span>
              <h2 className="mt-2 text-3xl font-semibold text-brand-navy">Les labels doivent être clairs pour les acheteurs.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                MotoPayee peut publier une annonce revue sans prétendre que le véhicule est inspecté. Les vendeurs qui fournissent plus de preuves peuvent obtenir plus de signaux de confiance.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {trustLevels.map((level) => (
                <div key={level.label} className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm font-bold text-brand-navy">{level.label}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-500">{level.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-slate-50 px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-green">Processus</span>
              <h2 className="mt-2 text-3xl font-semibold text-brand-navy">Simple pour le vendeur, structuré pour l’acheteur.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Le lancement vise à construire une offre solide: annonces de particuliers, concessions pilotes et véhicules éligibles au financement quand les informations sont suffisantes.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link href="/inspection" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-brand-navy hover:bg-slate-100">
                  Voir l’inspection
                </Link>
                <Link href="/trust" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-brand-navy hover:bg-slate-100">
                  Comprendre les labels
                </Link>
                <Link href="/dealers" className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-brand-navy hover:bg-slate-100">
                  Programme concessionnaires
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {processSteps.map((item) => (
                <div key={item.step} className="rounded-lg border border-slate-200 bg-white p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-green text-sm font-bold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-brand-navy">{item.label}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="seller-lead" className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-green">Contact vendeur</span>
              <h2 className="mt-2 text-3xl font-semibold text-brand-navy">Vous préférez parler avant de créer un compte?</h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Laissez vos informations. L’équipe MotoPayee peut vous rappeler, confirmer les détails du véhicule et vous aider à choisir entre publication simple, vérification ou inspection.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <LeadCaptureForm
                leadType="seller"
                source={source}
                campaignName={campaignName}
                defaultInterest="Je veux vendre mon véhicule sur MotoPayee."
              />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
