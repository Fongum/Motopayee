import { languageAlternates } from '@/i18n/server';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import PageHeader from '../(components)/PageHeader';
import FinancingCalculator from '../(components)/FinancingCalculator';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('CalculatorPage');
  return {
    alternates: await languageAlternates('/calculator'),
    title: t('vehicleFinancingCalculator'),
    description:
      t('estimateYourMonthlyPaymentsAnd'),
    openGraph: {
      title: t('motopayeeFinancingCalculator'),
      description: t('workOutYourMonthlyVehicle'),
      type: 'website',
    },
  };
}

export default function CalculatorPage() {
  const t = useTranslations('CalculatorPage');
  const STEPS = [
    {
      n: '1',
      title: t('chooseYourVehicle'),
      desc: t('browseOurReviewedListingsAnd'),
    },
    {
      n: '2',
      title: t('submitYourApplication'),
      desc: t('fillInYourApplicationOnline'),
    },
    {
      n: '3',
      title: t('quickReview'),
      desc: t('ourTeamReviewsYourApplication'),
    },
    {
      n: '4',
      title: t('payoutAndHandover'),
      desc: t('yourFinancingIsPaidOut'),
    },
  ];
  const FAQS = [
    {
      q: t('whoCanApplyForFinancing'),
      a: t('anyResidentOfCameroonWho'),
    },
    {
      q: t('whichDocumentsDoINeed'),
      a: t('aValidNationalIdCard'),
    },
    {
      q: t('howLongDoesApprovalTake'),
      a: t('ourTeamHandlesCompleteApplications'),
    },
    {
      q: t('whatInterestRateApplies'),
      a: t('ratesRangeFrom12To'),
    },
  ];
  return (
    <>
      <Navbar />
      <main className="bg-slate-50 min-h-screen">
        <PageHeader
          title={t('financingCalculator')}
          crumbs={[{ href: '/calculator', label: t('calculator') }]}
          description={t('enterTheVehiclePriceAnd')}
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
                <h2 className="text-base font-bold text-slate-900 mb-4">{t('howDoesItWork')}</h2>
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
                  {t('browseVehicles')}
                </Link>
              </div>

              {/* IMF partners note */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <p className="text-amber-800 text-xs font-semibold uppercase tracking-wide mb-1">{t('partnerMfis')}</p>
                <p className="text-amber-700 text-sm">
                  {t('motopayeeArrangesFinancingThroughA')}
                </p>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-12">
            <h2 className="text-xl font-bold text-slate-900 mb-6">{t('frequentlyAskedQuestions')}</h2>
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
