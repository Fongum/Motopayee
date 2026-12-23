import { languageAlternates } from '@/i18n/server';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import LeadCaptureForm from '../(components)/LeadCaptureForm';
import { campaignNameFromSearch, leadSourceFromSearch, type AcquisitionSearchParams } from '@/lib/campaigns';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('RentalPartnersPage');
  return {
    alternates: await languageAlternates('/rental-partners'),
    title: t('listAVehicleForRent'),
    description: t('listYourCarSuvVan'),
    openGraph: {
      title: t('listAVehicleForRent2'),
      description: t('motopayeeIsAddingVerifiedRental'),
      type: 'website',
    },
  };
}

export default async function RentalPartnersPage(
  props: {
    searchParams?: Promise<AcquisitionSearchParams>;
  }
) {
  const t = await getTranslations('RentalPartnersPage');
  const RENTAL_TYPES = [
    t('privateCarsAndSuvs'),
    t('vehiclesWithADriver'),
    t('vansBusesAndTrucks'),
    t('weddingAndEventVehicles'),
    t('businessAndTravelRentals'),
  ];
  const REQUIREMENTS = [
    t('ownerOrBusinessContactConfirmed'),
    t('vehiclePhotosAndLocationProvided'),
    t('dailyRateAndDepositConfirmed'),
    t('insuranceStatusAndRentalType'),
    t('selfdriveWithDriverOrBoth'),
  ];
  const PROCESS = [
    { step: '1', title: t('sendTheDetails'), text: t('sendTheOwnersContactDetails') },
    { step: '2', title: t('motopayeeReview'), text: t('ourTeamChecksTheOwner') },
    { step: '3', title: t('verifiedRentalPublished'), text: t('approvedVehiclesCanAppearOn') },
    { step: '4', title: t('receiveBookings'), text: t('bookingPaymentsAreTrackedThrough') },
  ];
  const searchParams = await props.searchParams;
  const campaignName = campaignNameFromSearch(searchParams, 'Rental partner page');
  const source = leadSourceFromSearch(searchParams);

  return (
    <>
      <Navbar />
      <main className="bg-white">
        <section className="bg-brand-navy-dark px-4 py-16 text-white sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-[76rem] gap-10 lg:grid-cols-[1fr_420px] lg:items-center">
            <div>
              <span className="inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
                {t('rentalPartnerProgramme')}
              </span>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.08] sm:text-5xl">
                {t('earnFromYourVehicleWith')}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                {t('motopayeeWelcomesOwnersRentalCompanies')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#rental-form" className="rounded-lg bg-brand-green px-6 py-3 text-sm font-bold text-white hover:bg-brand-green-dark">
                  {t('listAVehicle')}
                </a>
                <Link href="/hire" className="rounded-lg border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">
                  {t('seeTheRentals')}
                </Link>
              </div>
            </div>

            <div id="rental-form" className="rounded-xl border border-white/10 bg-white p-6 text-slate-900 shadow-panel">
              <h2 className="text-xl font-bold text-brand-navy">{t('askToJoin')}</h2>
              <p className="mt-2 text-sm text-slate-500">
                {t('leaveYourDetailsAndMotopayee')}
              </p>
              <div className="mt-5">
                <LeadCaptureForm
                  leadType="rental_owner"
                  source={source}
                  campaignName={campaignName}
                  defaultInterest={t('iWouldLikeToList')}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand-green">{t('vehiclesAccepted')}</span>
                <h2 className="mt-3 text-3xl font-semibold text-brand-navy">{t('typesOfRentalMotopayeeCan')}</h2>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {RENTAL_TYPES.map((item) => (
                    <div key={item} className="rounded-lg border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-800">
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                <h2 className="text-xl font-bold text-brand-navy">{t('beforeARentalGoesLive')}</h2>
                <div className="mt-5 space-y-3">
                  {REQUIREMENTS.map((item) => (
                    <div key={item} className="flex gap-3 rounded-lg bg-white p-3 text-sm text-slate-700">
                      <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-brand-green" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-50 px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-[0.22em] text-brand-green">{t('howItWorks')}</span>
              <h2 className="mt-3 text-3xl font-semibold text-brand-navy">{t('simpleToJoinClearRental')}</h2>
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

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <h2 className="text-2xl font-semibold text-brand-navy">{t('launchCommercialTerms')}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-700">
              {t('bookingCommissionStartsAt10')}
            </p>
            <a href="#rental-form" className="mt-6 inline-flex rounded-lg bg-brand-green px-6 py-3 text-sm font-bold text-white hover:bg-brand-green-dark">
              {t('listNow')}
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
