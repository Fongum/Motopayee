import Link from 'next/link';
import Image from 'next/image';
import { buildSupportUrl } from '@/lib/whatsapp';

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: 'Marketplace',
    links: [
      { href: '/listings', label: 'Acheter un véhicule' },
      { href: '/hire', label: 'Louer un véhicule' },
      { href: '/sell', label: 'Vendre un véhicule' },
      { href: '/imports', label: 'Importer des États-Unis' },
    ],
  },
  {
    title: 'Services',
    links: [
      { href: '/apply', label: 'Financement' },
      { href: '/calculator', label: 'Simulateur de prix' },
      { href: '/inspection', label: 'Inspection' },
      { href: '/trust', label: 'Labels de confiance' },
    ],
  },
  {
    title: 'Professionnels',
    links: [
      { href: '/dealers', label: 'Concessionnaires' },
      { href: '/rental-partners', label: 'Loueurs' },
      { href: '/finance-partners', label: 'IMF partenaires' },
    ],
  },
];

export default function Footer() {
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
              Acheter, vendre, louer et financer un véhicule au Cameroun — avec des annonces revues et des prix expliqués.
            </p>
            <a
              href={buildSupportUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/15 px-3.5 py-2 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/5"
            >
              <svg className="h-4 w-4 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path d="M12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.464 3.488 11.815 11.815 0 0012.05 0zm0 21.785h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884a9.825 9.825 0 019.881 9.892c-.003 5.45-4.437 9.884-9.885 9.884z" />
              </svg>
              Nous écrire sur WhatsApp
            </a>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title} className="md:col-span-2 md:col-start-auto [&:nth-child(2)]:md:col-start-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{col.title}</p>
              <ul className="mt-4 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-slate-300 transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} MotoPayee. Tous droits réservés.</p>
          <p>Marketplace automobile · Cameroun</p>
        </div>
      </div>
    </footer>
  );
}
