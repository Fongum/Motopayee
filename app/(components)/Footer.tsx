import Link from '@/i18n/Link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { buildSupportUrl } from '@/lib/whatsapp';
import { LEGAL_READY } from '@/lib/legal/details';

const COLUMNS = [
  {
    title: 'marketplace',
    links: [
      { href: '/listings', key: 'buy' },
      { href: '/hire', key: 'hire' },
      { href: '/sell', key: 'sell' },
      { href: '/imports', key: 'imports' },
    ],
  },
  {
    title: 'services',
    links: [
      { href: '/apply', key: 'finance' },
      { href: '/calculator', key: 'calculator' },
      { href: '/inspection', key: 'inspection' },
      { href: '/trust', key: 'trust' },
    ],
  },
  {
    title: 'professionals',
    links: [
      { href: '/dealers', key: 'dealers' },
      { href: '/rental-partners', key: 'rentalPartners' },
      { href: '/finance-partners', key: 'financePartners' },
    ],
  },
] as const;

export default function Footer() {
  const t = useTranslations('Footer');
  const common = useTranslations('Common');
  return (
    <footer className="bg-brand-navy-dark text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-10 py-14 md:grid-cols-12 md:gap-8">
          <div className="col-span-2 md:col-span-4">
            <Image
              src="/brand/logo-horizontal-white.webp"
              alt="MotoPayee"
              width={652}
              height={117}
              className="h-9 w-auto"
            />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-400">
              {t('tagline')}
            </p>
            <a
              href={buildSupportUrl(common('whatsappMessage'))}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/5"
            >
              <svg className="h-4 w-4 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path d="M12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.464 3.488 11.815 11.815 0 0012.05 0zm0 21.785h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884a9.825 9.825 0 019.881 9.892c-.003 5.45-4.437 9.884-9.885 9.884z" />
              </svg>
              {t('whatsapp')}
            </a>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title} className="md:col-span-2 md:col-start-auto [&:nth-child(2)]:md:col-start-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{t(col.title)}</p>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-slate-300 transition-colors hover:text-white">
                      {t(l.key)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('rights', { year: String(new Date().getFullYear()) })}</p>
          {LEGAL_READY && (
            <p className="flex gap-5 text-slate-300">
              <Link href="/privacy" className="hover:text-white">{t('privacy')}</Link>
              <Link href="/terms" className="hover:text-white">{t('terms')}</Link>
            </p>
          )}
          <p>{t('place')}</p>
        </div>
      </div>
    </footer>
  );
}
