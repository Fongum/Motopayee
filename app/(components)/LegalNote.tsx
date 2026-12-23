import { useTranslations } from 'next-intl';
import Link from '@/i18n/Link';
import { LEGAL_READY } from '@/lib/legal/details';

/** Says what happens to the data in a form. Hidden until the pages it links to are public. */
export default function LegalNote({ kind = 'request', className = '' }: { kind?: 'request' | 'account' | 'documents'; className?: string }) {
  const t = useTranslations('Legal');
  if (!LEGAL_READY) return null;
  const link = 'underline underline-offset-2 hover:text-brand-navy';
  return (
    <p className={`text-sm leading-relaxed text-slate-500 ${className}`}>
      {t.rich(`note.${kind}`, {
        privacy: (chunks) => <Link href="/privacy" className={link}>{chunks}</Link>,
        terms: (chunks) => <Link href="/terms" className={link}>{chunks}</Link>,
      })}
    </p>
  );
}
