import type { Metadata } from 'next';
import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import PageHeader from '../(components)/PageHeader';
import FinancingCalculator from '../(components)/FinancingCalculator';

export const metadata: Metadata = {
  title: 'Simulateur de financement automobile',
  description:
    'Estimez vos mensualités et vérifiez votre éligibilité au financement véhicule au Cameroun. Apport initial, durée, taux — simulation instantanée et gratuite.',
  openGraph: {
    title: 'Simulateur de financement MotoPayee',
    description: 'Calculez vos mensualités de financement auto au Cameroun en quelques secondes.',
    type: 'website',
  },
};

const STEPS = [
  {
    n: '1',
    title: 'Choisissez votre véhicule',
    desc: 'Parcourez nos annonces vérifiées et sélectionnez le véhicule qui vous convient.',
  },
  {
    n: '2',
    title: 'Déposez votre dossier',
    desc: 'Remplissez votre demande en ligne et téléchargez vos justificatifs en quelques minutes.',
  },
  {
    n: '3',
    title: 'Vérification rapide',
    desc: 'Notre équipe examine votre dossier et vous répond sous 48 heures ouvrées.',
  },
  {
    n: '4',
    title: 'Décaissement & livraison',
    desc: "Votre financement est décaissé via nos IMF partenaires et vous repartez avec votre véhicule.",
  },
];

const FAQS = [
  {
    q: "Qui peut bénéficier du financement MotoPayee?",
    a: "Tout résident camerounais justifiant d'un revenu régulier peut déposer un dossier. Les salariés, travailleurs indépendants et chefs d'entreprise sont éligibles.",
  },
  {
    q: "Quels documents sont nécessaires?",
    a: "CNI en cours de validité, 3 derniers bulletins de salaire (ou déclarations CNPS), relevé de compte bancaire de 3 mois, et justificatif de domicile.",
  },
  {
    q: "Combien de temps prend l'approbation?",
    a: "Notre équipe traite les dossiers complets en moins de 48 heures ouvrées. Vous recevrez une notification SMS à chaque étape.",
  },
  {
    q: "Quel est le taux d'intérêt appliqué?",
    a: "Les taux varient entre 12% et 24% par an selon le partenaire IMF et votre profil. La simulation vous donne une estimation — le taux exact est confirmé à l'approbation.",
  },
];

export default function CalculatorPage() {
  return (
    <>
      <Navbar />
      <main className="bg-slate-50 min-h-screen">
        <PageHeader
          title="Simulateur de financement"
          crumbs={[{ href: '/calculator', label: 'Simulateur' }]}
          description="Entrez le prix du véhicule et votre revenu pour estimer une mensualité et votre éligibilité. Résultat indicatif : la décision finale revient à l’IMF partenaire."
        />

        <div className="container-page py-10">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            {/* Calculator */}
            <div className="lg:col-span-3">
              <FinancingCalculator />
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-2 space-y-6">
              {/* How it works */}
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-base font-bold text-slate-900 mb-4">Comment ça marche?</h2>
                <div className="space-y-4">
                  {STEPS.map(({ n, title, desc }) => (
                    <div key={n} className="flex gap-3">
                      <div className="w-7 h-7 rounded-full bg-brand-navy text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {n}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Link
                  href="/listings"
                  className="mt-5 block w-full text-center bg-brand-green text-white text-sm font-semibold py-3 rounded-lg hover:bg-brand-green-dark transition"
                >
                  Parcourir les véhicules
                </Link>
              </div>

              {/* IMF partners note */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-amber-800 text-xs font-semibold uppercase tracking-wide mb-1">Partenaires IMF</p>
                <p className="text-amber-700 text-sm">
                  {"MotoPayee facilite le financement via un réseau d'institutions de microfinance agréées au Cameroun. Le décaissement se fait directement auprès du vendeur."}
                </p>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-12">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Questions fréquentes</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FAQS.map(({ q, a }) => (
                <div key={q} className="bg-white rounded-xl border border-slate-200 p-5">
                  <p className="font-semibold text-slate-900 text-sm mb-2">{q}</p>
                  <p className="text-sm text-slate-500 leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
