import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { languageAlternates } from '@/i18n/server';
import { LEGAL_CONTENT, LEGAL_TOKEN, type LegalBlock, type LegalPageName } from '@/lib/legal/content';
import { LEGAL_DETAILS, LEGAL_LABELS, LEGAL_READY, canShowLegal, type LegalKey } from '@/lib/legal/details';
import Navbar from './Navbar';
import Footer from './Footer';

const language = (locale: string) => (locale === 'en' ? 'en' : 'fr');

export async function legalMetadata(name: LegalPageName): Promise<Metadata> {
  const page = LEGAL_CONTENT[name][language(await getLocale())];
  return {
    title: page.title,
    description: page.intro,
    alternates: await languageAlternates(`/${name}`),
    ...(LEGAL_READY ? {} : { robots: { index: false, follow: false } }),
  };
}

function Filled({ text }: { text: string }) {
  const t = useTranslations('Legal');
  const lang = language(useLocale());
  // split() with a capture group alternates plain text and detail names.
  return text.split(LEGAL_TOKEN).map((part, i) => {
    if (i % 2 === 0) return part;
    const value = LEGAL_DETAILS[part as LegalKey];
    if (value) return typeof value === 'string' ? value : value[lang];
    return <mark key={i} className="rounded bg-amber-100 px-1 text-amber-950">[{t('toFill')} {LEGAL_LABELS[part as LegalKey][lang]}]</mark>;
  });
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') return <p><Filled text={block} /></p>;
  if ('list' in block) {
    return <ul className="list-disc space-y-1.5 pl-5 marker:text-slate-400">{block.list.map((item) => <li key={item}><Filled text={item} /></li>)}</ul>;
  }
  const { head, rows } = block.table;
  return (
    <table className="w-full border-collapse text-left text-[15px]">
      <thead className="sr-only sm:not-sr-only">
        <tr className="border-b border-slate-300 sm:table-row">{head.map((h) => <th key={h} scope="col" className="py-2 pr-6 font-semibold text-brand-navy">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]} className="block border-b border-slate-200 py-3 sm:table-row sm:py-0">
            <th scope="row" className="block font-semibold text-slate-900 sm:table-cell sm:w-2/5 sm:py-3 sm:pr-6 sm:align-top sm:font-medium"><Filled text={row[0]} /></th>
            {row.slice(1).map((cell, i) => <td key={i} className="block pt-1 sm:table-cell sm:py-3 sm:pr-6 sm:align-top"><Filled text={cell} /></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Body({ name }: { name: LegalPageName }) {
  const t = useTranslations('Legal');
  const page = LEGAL_CONTENT[name][language(useLocale())];
  return (
    <main className="bg-white">
      {!LEGAL_READY && <p role="note" className="bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-950">{t('draft')}</p>}
      <div className="container-page grid gap-10 py-10 sm:py-16 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <h1 className="text-4xl font-semibold leading-tight text-brand-navy sm:text-5xl">{page.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-slate-700">{page.intro}</p>
          <nav aria-label={t('contents')} className="mt-8 print:hidden">
            <h2 className="text-base font-semibold text-brand-navy">{t('contents')}</h2>
            <ul className="mt-2 text-[15px]">
              {page.sections.map((s) => (
                <li key={s.id}><a href={`#${s.id}`} className="block py-1.5 text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-brand-navy hover:decoration-brand-green">{s.title}</a></li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="max-w-2xl space-y-10 lg:col-span-8">
          {page.sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="scroll-mt-24">
              <h2 id={`${s.id}-title`} className="break-after-avoid text-2xl font-semibold text-brand-navy">{s.title}</h2>
              <div className="mt-3 space-y-4 text-base leading-relaxed text-slate-700">
                {s.body.map((block, i) => <Block key={i} block={block} />)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export default function LegalDocument({ name }: { name: LegalPageName }) {
  if (!canShowLegal()) notFound();
  return (
    <>
      <div className="print:hidden"><Navbar /></div>
      <Body name={name} />
      <div className="print:hidden"><Footer /></div>
    </>
  );
}
