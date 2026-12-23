import { useTranslations } from 'next-intl';
import Link from '@/i18n/Link';
import VehicleRequestForm from './VehicleRequestForm';

/** The request form next to what happens once it is sent. */
export default function VehicleRequest({
  title,
  text,
  request,
}: {
  title?: string;
  text?: string;
  request?: { vehicle?: string; budget?: number; financing?: boolean };
}) {
  const t = useTranslations('VehicleRequest');
  return (
    <section id="demande" aria-labelledby="demande-title" className="scroll-mt-20 bg-brand-navy-dark text-white">
      <div className="container-page grid gap-8 py-12 sm:py-20 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-10">
        <div className="lg:col-span-5">
          <h2 id="demande-title" className="text-3xl font-semibold leading-tight sm:text-4xl">{title ?? t('title')}</h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-slate-300">{text ?? t('text')}</p>
        </div>
        {/* On a phone the form comes before the explanation. */}
        <div className="lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
          <VehicleRequestForm {...request} />
        </div>
        <div className="lg:col-span-5">
          <h3 className="text-base font-semibold">{t('nextTitle')}</h3>
          <ol className="mt-3 max-w-md list-decimal space-y-2.5 pl-5 text-[15px] leading-relaxed text-slate-300 marker:font-semibold marker:text-white">
            <li>{t('next1')}</li>
            <li>{t('next2')}</li>
            <li>
              {t.rich('next3', {
                link: (chunks) => <Link href="/imports/request" className="text-white underline underline-offset-4 hover:no-underline">{chunks}</Link>,
              })}
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
