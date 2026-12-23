import type { Metadata } from 'next';
import { languageAlternates } from '@/i18n/server';
import { getTranslations } from 'next-intl/server';
import Link from '@/i18n/Link';
import Navbar from '@/app/(components)/Navbar';
import Footer from '@/app/(components)/Footer';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import ImportRequestForm from './ImportRequestForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ImportsPage');
  return {
    title: t('requestMetaTitle'),
    alternates: await languageAlternates('/imports/request'),
  };
}

export default async function ImportRequestPage(
  props: {
    searchParams: Promise<{
      offer_id?: string;
      make?: string;
      model?: string;
      year_min?: string;
      year_max?: string;
      budget_max_xaf?: string;
    }>;
  }
) {
  const t = await getTranslations('ImportsPage');
  const roles = await getTranslations('Roles');
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  const isBuyer = user?.role === 'buyer';
  const linkedOffer = searchParams.offer_id
    ? await supabaseAdmin
        .from('import_offers')
        .select('id, headline')
        .eq('id', searchParams.offer_id)
        .eq('status', 'active')
        .maybeSingle()
    : null;

  const initialValues = {
    offerId: linkedOffer?.data?.id ?? '',
    make: searchParams.make ?? '',
    model: searchParams.model ?? '',
    yearMin: searchParams.year_min ?? '',
    yearMax: searchParams.year_max ?? '',
    budgetMaxXaf: searchParams.budget_max_xaf ?? '',
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          <section className="rounded-xl bg-brand-navy-dark px-8 py-10 text-white">
            <span className="inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-blue-100">
              {t('assistedImport')}
            </span>
            <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
              {t('tellMotopayeeWhatYouWould')}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
              {t('tellUsWhichVehicleYou')}
            </p>
          </section>

          <section className="grid gap-6 lg:grid-cols-[1.6fr,1fr]">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              {isBuyer ? (
                <>
                  {linkedOffer?.data && (
                    <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-800">
                      {t('quoteRequestFor')} <span className="font-semibold">{linkedOffer.data.headline}</span>{t('youCanAdjustTheCriteria')}
                    </div>
                  )}
                  <ImportRequestForm initialValues={initialValues} />
                </>
              ) : !user ? (
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-slate-900">{t('buyerAccountRequired')}</h2>
                  <p className="text-sm leading-7 text-slate-600">
                    {t('importRequestsArePartOf')}
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/login"
                      className="rounded-lg bg-brand-navy px-5 py-3 text-sm font-semibold text-white hover:bg-brand-navy-dark"
                    >
                      {t('logIn')}
                    </Link>
                    <Link
                      href="/register?role=buyer"
                      className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {t('createABuyerAccount')}
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-slate-900">{t('switchToABuyerAccount')}</h2>
                  <p className="text-sm leading-7 text-slate-600">
                    {t('yourCurrentAccountHasThe')} <span className="font-semibold">{roles(user.role)}</span>{t('importRequestsCanOnlyBe')}
                  </p>
                  <Link
                    href="/"
                    className="inline-flex rounded-lg bg-brand-navy px-5 py-3 text-sm font-semibold text-white hover:bg-brand-navy-dark"
                  >
                    {t('backToHome')}
                  </Link>
                </div>
              )}
            </div>

            <aside className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">{t('whatHappensNext')}</h2>
                <ol className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                  <li>{t('n1MotopayeeReviewsYourRequest')}</li>
                  <li>{t('n2WeLookForMatching')}</li>
                  <li>{t('n3YouReceiveAQuote')}</li>
                  <li>{t('n4NothingIsBoughtUntil')}</li>
                </ol>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-amber-900">{t('important')}</h2>
                <p className="mt-3 text-sm leading-6 text-amber-800">
                  {t('youCanHandleCustomsClearance')}
                </p>
              </div>
            </aside>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
