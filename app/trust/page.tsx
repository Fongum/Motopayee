import { languageAlternates } from '@/i18n/server';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import Link from '@/i18n/Link';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('TrustPage');
  return {
    alternates: await languageAlternates('/trust'),
    title: t('trustAndVerification'),
    description:
      t('understandMotopayeesLabelsReviewedListing'),
  };
}

export default function TrustPage() {
  const t = useTranslations('TrustPage');
  const labels = [
    {
      name: t('reviewedByMotopayee'),
      means: t('motopayeeReviewedTheBasicsBefore'),
      limits: t('thisDoesNotMeanThe'),
    },
    {
      name: t('verifiedSeller'),
      means: t('motopayeeHasConfirmedTheSellers'),
      limits: t('thisDoesNotInItself'),
    },
    {
      name: t('documentsReviewed'),
      means: t('motopayeeHasReviewedTheAvailable'),
      limits: t('thisDoesNotReplaceThe'),
    },
    {
      name: t('inspected'),
      means: t('aMotopayeeAgentHasInspected'),
      limits: t('thisLowersTheRiskBut'),
    },
    {
      name: t('eligibleForFinancing'),
      means: t('theVehicleCanBePut'),
      limits: t('motopayeeIsNotTheLender'),
    },
    {
      name: t('verifiedRental'),
      means: t('motopayeeHasReviewedTheOwner'),
      limits: t('thisDoesNotGuaranteeHow'),
    },
    {
      name: t('trustedDealer'),
      means: t('theDealerTakesPartIn'),
      limits: t('thisDoesNotMeanThat'),
    },
  ];
  const avoidClaims = [
    t('everyVehicleIsVerified'),
    t('everyVehicleIsInspected'),
    t('financingIsGuaranteed'),
    t('motopayeeGuaranteesTheTransaction'),
    t('noRisk'),
  ];
  return (
    <>
      <Navbar />
      <main className="bg-white">
        <section className="bg-brand-navy-dark px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-5 inline-flex text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/90">
              {t('trustAtMotopayee')}
            </div>
            <h1 className="max-w-4xl text-4xl font-semibold leading-[1.08] text-white sm:text-5xl">
              {t('trustLabelsShouldSayExactly')}
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-7 text-slate-300/80">
              {t('motopayeeHelpsReduceRiskBy')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/listings" className="inline-flex items-center justify-center rounded-lg bg-brand-green px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-green-dark">
                {t('seeTheListings')}
              </Link>
              <Link href="/inspection" className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/15">
                {t('requestAnInspection')}
              </Link>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[76rem]">
            <div className="mb-8 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-green">{t('labels')}</span>
              <h2 className="mt-2 text-3xl font-semibold text-brand-navy">{t('whatEachLabelMeans')}</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {labels.map((label) => (
                <article key={label.name} className="rounded-lg border border-slate-200 bg-slate-50 p-6">
                  <h3 className="text-lg font-bold text-brand-navy">{label.name}</h3>
                  <div className="mt-4 grid gap-4 text-sm leading-6 sm:grid-cols-2">
                    <div>
                      <p className="font-semibold text-slate-900">{t('whatItMeans')}</p>
                      <p className="mt-1 text-slate-600">{label.means}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{t('whatItDoesNotMean')}</p>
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
              <h2 className="text-2xl font-semibold text-brand-navy">{t('forBuyers')}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {t('compareListingsByTheirTrust')}
              </p>
              <Link href="/inspection" className="mt-5 inline-flex rounded-lg bg-brand-navy px-5 py-3 text-sm font-semibold text-white hover:bg-brand-navy-dark">
                {t('seeTheInspectionService')}
              </Link>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-2xl font-semibold text-brand-navy">{t('forSellers')}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {t('aFreeListingCanBe')}
              </p>
              <Link href="/sell" className="mt-5 inline-flex rounded-lg bg-brand-green px-5 py-3 text-sm font-semibold text-white hover:bg-brand-green-dark">
                {t('sellAVehicle')}
              </Link>
            </div>
          </div>
        </section>

        <section className="px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl rounded-xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-2xl font-semibold text-amber-950">{t('whatMotopayeeDoesNotPromise')}</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {avoidClaims.map((claim) => (
                <div key={claim} className="rounded-lg border border-amber-200 bg-white px-4 py-3 text-sm font-semibold text-amber-900">
                  {claim}
                </div>
              ))}
            </div>
            <p className="mt-5 text-sm leading-6 text-amber-900">
              {t('trustComesFromHonestLabels')}
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
