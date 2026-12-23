'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from '@/i18n/Link';
import { usePathname } from '@/i18n/navigation';
import { currentAccountLink, type AccountLink } from '@/lib/account-links';

/** The account pages on a phone, where the sidebar is hidden. */
export default function AccountMenu({ links }: { links: AccountLink[] }) {
  const t = useTranslations('AccountForm');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const current = currentAccountLink(links, pathname);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open]);

  return (
    <div className="border-t border-gray-100 md:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 text-left text-sm sm:px-6"
      >
        <span className="font-semibold text-[#1a3a6b]">{t('accountMenu')}</span>
        <span className="flex min-w-0 items-center gap-2 text-gray-500">
          {current && <span className="truncate">{current.label}</span>}
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`h-4 w-4 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          >
            <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      <nav
        id="account-menu"
        aria-label={t('accountMenu')}
        hidden={!open}
        className="max-h-[calc(100dvh-7rem)] overflow-y-auto border-t border-gray-100 px-2 py-2 sm:px-4"
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={link === current ? 'page' : undefined}
            onClick={() => setOpen(false)}
            className={`flex min-h-11 items-center rounded-lg px-3 text-sm ${
              link === current ? 'bg-[#3d9e3d]/10 font-semibold text-[#1a3a6b]' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
