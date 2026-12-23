import { languageAlternates } from '@/i18n/server';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import LeadCaptureForm from '../(components)/LeadCaptureForm';
import { campaignNameFromSearch, leadSourceFromSearch, type AcquisitionSearchParams } from '@/lib/campaigns';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('DealersPage');
  return {
    alternates: await languageAlternates('/dealers'),
    title: t('dealerPilotProgramme'),
    description: t('joinMotopayeesFree6monthDealer'),
  };
}

export default async function DealersPage(
  props: {
    searchParams?: Promise<AcquisitionSearchParams>;
  }
) {
  const t = await getTranslations('DealersPage');
  const DEALER_BENEFITS = [
    {
      title: t('free6monthPilot'),
      text: t('selectedDealersCanJoinWith'),
    },
    {
      title: t('helpPreparingYourStock'),
      text: t('motopayeeHelpsYouOrganiseVehicle'),
    },
    {
      title: t('buyersSentToYou'),
      text: t('weFollowUpOnEnquiries'),
    },
    {
      title: t('financingReview'),
      text: t('vehiclesThatMeetOurPartners'),
    },
  ];
  const DEALER_RULES = [
    t('giveAccuratePricesAndUptodate'),
    t('sendUsablePhotosAndQuickly'),
    t('replyQuicklyToLeadsFrom'),
    t('doNotAdvertiseAVehicle'),
    t('handleLeadsFromMotopayeeThrough'),
  ];
  const PROCESS = [
    { step: '1', title: t('applyForThePilot'), text: t('sendTheDealershipNameContact') },
    { step: '2', title: t('agreeToThePilotRules'), text: t('motopayeeConfirmsHowLeadsAre') },
    { step: '3', title: t('submitYourFirstBatch'), text: t('startWith5To10') },
    { step: '4', title: t('trackYourLeads'), text: t('motopayeeSendsYouEnquiriesFollows') },
  ];
  const searchParams = await props.searchParams;
  const campaignName = campaignNameFromSearch(searchParams, 'Dealer pilot page');
  const source = leadSourceFromSearch(searchParams);

  return (
    <>
      <Navbar />
      <main className="bg-white">
        <section className="bg-brand-navy-dark px-4 py-16 text-white sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-10 lg:grid-cols-[1fr_420px] lg:items-center">
            <div>
              <span className="inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
                {t('freeDealerPilot')}
              </span>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl">
                {t('joinMotopayeeAsALaunch')}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {t('motopayeeIsSelectingDealersAcross')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#dealer-form" className="rounded-lg bg-brand-green px-6 py-3 text-sm font-bold text-white hover:bg-brand-green-dark">
                  {t('requestAPilotCall')}
                </a>
                <Link href="/listings" className="rounded-lg border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">
                  {t('seeTheMarketplace')}
                </Link>
              </div>
            </div>

            <div id="dealer-form" className="rounded-xl border border-white/10 bg-white p-6 text-slate-900 shadow-panel">
              <h2 className="text-xl font-bold text-brand-navy">{t('askToJoinAsA')}</h2>
              <p className="mt-2 text-sm text-slate-500">
                {t('leaveYourDetailsAndMotopayee')}
              </p>
              <div className="mt-5">
                <LeadCaptureForm
                  leadType="dealer"
                  source={source}
                  campaignName={campaignName}
                  defaultInterest={t('iWouldLikeToJoin')}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand-green">{t('whatThePilotOffers')}</span>
              <h2 className="mt-3 text-3xl font-semibold text-brand-navy">{t('whatSelectedDealersReceive')}</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {DEALER_BENEFITS.map((item) => (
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
              <h2 className="text-xl font-bold text-brand-navy">{t('whatWeAskOfDealers')}</h2>
              <div className="mt-5 space-y-3">
                {DEALER_RULES.map((item) => (
                  <div key={item} className="flex gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                    <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-brand-green" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-xl font-bold text-brand-navy">{t('pilotGoals')}</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  ['3-5', t('pilotDealers')],
                  ['5-10', t('vehiclesInTheFirstBatch')],
                  ['5-10', t('financingCandidates')],
                  [t('n6Months'), t('freePilotPeriod')],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-lg bg-white p-4">
                    <p className="text-2xl font-extrabold text-brand-navy">{value}</p>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand-green">{t('process')}</span>
              <h2 className="mt-3 text-3xl font-semibold text-brand-navy">{t('fromFirstCallToActive')}</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {PROCESS.map((item) => (
                <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-navy text-sm font-bold text-white">
                    {item.step}
                  </span>
                  <h3 className="mt-4 font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
