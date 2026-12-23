import { languageAlternates } from '@/i18n/server';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import LeadCaptureForm from '../(components)/LeadCaptureForm';
import { campaignNameFromSearch, leadSourceFromSearch, type AcquisitionSearchParams } from '@/lib/campaigns';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('InspectionPage');
  return {
    alternates: await languageAlternates('/inspection'),
    title: t('vehicleInspection'),
    description: t('requestAMotopayeeVehicleInspection'),
    openGraph: {
      title: t('motopayeeVehicleInspection'),
      description: t('inspectionsStartAtAround15000'),
      type: 'website',
    },
  };
}

export default async function InspectionPage(
  props: {
    searchParams?: Promise<AcquisitionSearchParams>;
  }
) {
  const t = await getTranslations('InspectionPage');
  const INSPECTION_TYPES = [
    {
      title: t('inspectionForBuyers'),
      text: t('forBuyersWhoWantMotopayee'),
    },
    {
      title: t('inspectionForSellers'),
      text: t('forSellersWhoWantTo'),
    },
    {
      title: t('financingCheck'),
      text: t('forVehiclesBeingConsideredFor'),
    },
    {
      title: t('rentalCheck'),
      text: t('forOwnersBeforeAVehicle'),
    },
  ];
  const CHECKS = [
    t('exteriorAndInteriorConditionCheck'),
    t('odometerReadingWhereAvailable'),
    t('notesOnVisibleDefectsAnd'),
    t('checkOfTheVehiclesLocation'),
    t('inspectionDateAndAgentsReport'),
    t('recommendationForAPublicTrust'),
  ];
  const LIMITS = [
    t('anInspectionLowersTheRisk'),
    t('itIsNotAFull'),
    t('motopayeeDoesNotGuaranteeFinancing'),
  ];
  const searchParams = await props.searchParams;
  const campaignName = campaignNameFromSearch(searchParams, 'Inspection page');
  const source = leadSourceFromSearch(searchParams);

  return (
    <>
      <Navbar />
      <main className="bg-white">
        <section className="bg-brand-navy-dark px-4 py-16 text-white sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-10 lg:grid-cols-[1fr_420px] lg:items-center">
            <div>
              <span className="inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
                {t('motopayeeInspection')}
              </span>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl">
                {t('requestAnInspectionBeforeYou')}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {t('motopayeeInspectionsGiveBuyersSellers')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#inspection-form" className="rounded-lg bg-brand-green px-6 py-3 text-sm font-bold text-white hover:bg-brand-green-dark">
                  {t('requestAnInspection')}
                </a>
                <Link href="/listings" className="rounded-lg border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">
                  {t('seeTheListings')}
                </Link>
              </div>
            </div>

            <div id="inspection-form" className="rounded-xl border border-white/10 bg-white p-6 text-slate-900 shadow-panel">
              <h2 className="text-xl font-bold text-brand-navy">{t('requestFollowup')}</h2>
              <p className="mt-2 text-sm text-slate-500">
                {t('leaveYourDetailsAndMotopayee')}
              </p>
              <div className="mt-5 rounded-lg border border-green-100 bg-green-50 p-4">
                <p className="text-sm font-bold text-green-800">{t('startingPrice15000Xaf')}</p>
                <p className="mt-1 text-xs leading-6 text-green-700">
                  {t('theFinalPriceMayVary')}
                </p>
              </div>
              <div className="mt-5">
                <LeadCaptureForm
                  leadType="inspection"
                  source={source}
                  campaignName={campaignName}
                  defaultInterest={t('iWouldLikeAMotopayee')}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand-green">{t('inspectionOptions')}</span>
              <h2 className="mt-3 text-3xl font-semibold text-brand-navy">{t('oneInspectionServiceSeveralUses')}</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {INSPECTION_TYPES.map((item) => (
                <div key={item.title} className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-slate-50 px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-8 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold text-brand-navy">{t('whatMotopayeeChecks')}</h2>
              <div className="mt-5 space-y-3">
                {CHECKS.map((item) => (
                  <div key={item} className="flex gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                    <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-brand-green" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
              <h2 className="text-xl font-bold text-amber-950">{t('clearLimits')}</h2>
              <div className="mt-5 space-y-3">
                {LIMITS.map((item) => (
                  <div key={item} className="flex gap-3 rounded-lg bg-white p-3 text-sm text-amber-900">
                    <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-brand-green" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <h2 className="text-2xl font-semibold text-brand-navy">{t('alreadyLookingAtAMotopayee')}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-700">
              {t('openTheListingAndUse')}
            </p>
            <Link href="/listings" className="mt-6 inline-flex rounded-lg bg-brand-navy px-6 py-3 text-sm font-bold text-white hover:bg-brand-navy-dark">
              {t('findTheListing')}
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
