import Link from '@/i18n/Link';

/** Neutral empty / error state: an outline icon, one line, one optional action. */
export default function EmptyState({
  title,
  description,
  action,
  tone = 'empty',
  compact = false,
}: {
  title: string;
  description?: string;
  action?: { href: string; label: string };
  tone?: 'empty' | 'error';
  /** Shorter, for when something useful follows. */
  compact?: boolean;
}) {
  return (
    <div className={`card flex flex-col items-center px-6 text-center ${compact ? 'pb-8 pt-4' : 'py-16'}`}>
      <span className={`${compact ? 'hidden' : 'flex'} h-12 w-12 items-center justify-center rounded-full border border-slate-200 text-slate-400`}>
        {tone === 'error' ? (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        ) : (
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        )}
      </span>
      <p className="mt-4 text-base font-semibold text-brand-navy">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">{description}</p>}
      {action && (
        <Link href={action.href} className="btn-secondary mt-6">{action.label}</Link>
      )}
    </div>
  );
}
