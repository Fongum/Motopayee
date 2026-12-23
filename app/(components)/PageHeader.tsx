import { useTranslations } from 'next-intl';
import Link from '@/i18n/Link';

type Crumb = { href: string; label: string };

/**
 * Light page header for browse / tool pages (listings, hire, calculator…).
 * Marketing pages keep their navy hero; this is the quieter, left-aligned
 * header used where the content itself is the point.
 */
export default function PageHeader({
  title,
  description,
  eyebrow,
  crumbs,
  actions,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  eyebrow?: string;
  crumbs?: Crumb[];
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const t = useTranslations('Shared');
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="container-page py-8 sm:py-10">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label={t('breadcrumb')} className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <Link href="/" className="hover:text-brand-navy">{t('home')}</Link>
            {crumbs.map((c) => (
              <span key={c.href} className="flex items-center gap-1.5">
                <span aria-hidden className="text-slate-300">/</span>
                <Link href={c.href} className="hover:text-brand-navy">{c.label}</Link>
              </span>
            ))}
          </nav>
        )}
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
            <h1 className="text-3xl font-semibold text-brand-navy sm:text-[2.125rem]">{title}</h1>
            {description && <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2.5">{actions}</div>}
        </div>
        {children}
      </div>
    </div>
  );
}
