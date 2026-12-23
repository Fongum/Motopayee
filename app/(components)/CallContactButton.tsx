'use client';

import { useTranslations } from 'next-intl';
import { trackContact } from '@/lib/track-contact';
import type { ContactSurface } from '@/lib/contact-events';

interface Props {
  phone: string;
  label?: string;
  className?: string;
  surface?: ContactSurface;
  listingId?: string;
  hireListingId?: string;
}

/** `tel:` link that records the contact intent before handing off to the dialer. */
export default function CallContactButton({
  phone,
  label,
  className,
  surface,
  listingId,
  hireListingId,
}: Props) {
  const t = useTranslations('Shared');
  return (
    <a
      href={`tel:${phone}`}
      onClick={() => {
        if (surface) trackContact({ surface, channel: 'call', listingId, hireListingId });
      }}
      className={className ?? 'inline-flex items-center justify-center border border-slate-300 text-slate-700 font-medium px-4 py-2.5 rounded-lg hover:bg-slate-50 transition text-sm'}
    >
      {label ?? t('call')}
    </a>
  );
}
