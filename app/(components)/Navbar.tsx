'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { logout, useUser } from '@/lib/auth/client';
import { useRouter, usePathname } from 'next/navigation';

const PRIMARY_LINKS = [
  { href: '/listings', label: 'Acheter' },
  { href: '/hire', label: 'Louer' },
  { href: '/sell', label: 'Vendre' },
  { href: '/apply', label: 'Financement' },
  { href: '/imports', label: 'Import US' },
];

const MORE_LINKS = [
  { href: '/calculator', label: 'Simulateur de prix', desc: 'Estimez la valeur d’un véhicule' },
  { href: '/inspection', label: 'Inspection', desc: 'Faites inspecter avant d’acheter' },
  { href: '/trust', label: 'Labels de confiance', desc: 'Ce que signifient nos badges' },
  { href: '/dealers', label: 'Concessionnaires', desc: 'Programme vendeurs professionnels' },
  { href: '/rental-partners', label: 'Loueurs', desc: 'Mettez votre flotte en location' },
  { href: '/finance-partners', label: 'IMF partenaires', desc: 'Financement automobile' },
];

export default function Navbar() {
  const { user, loading } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const router = useRouter();
  const pathname = usePathname();
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = () => {
      fetch('/api/messages/unread-count')
        .then((r) => r.json())
        .then((d) => setUnreadCount(d.count ?? 0))
        .catch(() => {});
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!moreOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMoreOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [moreOpen]);

  // Close the mobile menu on navigation.
  useEffect(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await logout();
    router.push('/');
    router.refresh();
  }

  function getPortalLink() {
    if (!user) return null;
    if (user.role === 'buyer') return { href: '/me/applications', label: 'Mes demandes' };
    if (user.role === 'seller_individual' || user.role === 'seller_dealer') return { href: '/me/listings', label: 'Mes annonces' };
    if (user.role === 'mfi_partner') return { href: '/mfi/applications', label: 'Demandes IMF' };
    if (user.role === 'inspector') return { href: '/inspector', label: 'Mes inspections' };
    if (['field_agent', 'verifier', 'admin'].includes(user.role)) return { href: '/admin/dashboard', label: 'Tableau de bord' };
    return null;
  }

  const portalLink = getPortalLink();
  const isActive = (href: string) => pathname === href || pathname?.startsWith(`${href}/`);
  const moreActive = MORE_LINKS.some((l) => isActive(l.href));

  const linkCls = (active: boolean) =>
    `relative inline-flex h-16 items-center text-[13.5px] font-medium transition-colors ${
      active
        ? 'text-brand-navy after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-brand-green'
        : 'text-slate-600 hover:text-brand-navy'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-6">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center" aria-label="MotoPayee — accueil">
            <Image
              src="/brand/logo-horizontal.webp"
              alt="MotoPayee"
              width={652}
              height={117}
              className="h-8 w-auto sm:h-9"
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden flex-1 items-center gap-7 lg:flex" aria-label="Navigation principale">
            {PRIMARY_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={linkCls(!!isActive(link.href))}>
                {link.label}
              </Link>
            ))}

            <div className="relative" ref={moreRef}>
              <button
                onClick={() => setMoreOpen((v) => !v)}
                className={`${linkCls(moreActive)} gap-1`}
                aria-expanded={moreOpen}
                aria-haspopup="true"
              >
                Services
                <svg className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {moreOpen && (
                <div className="absolute left-1/2 top-full z-50 mt-px w-[440px] -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-2 shadow-card-hover">
                  <div className="grid grid-cols-2 gap-1">
                    {MORE_LINKS.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setMoreOpen(false)}
                        className={`rounded-lg px-3 py-2.5 transition-colors ${
                          isActive(link.href) ? 'bg-slate-50' : 'hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-sm font-medium text-brand-navy">{link.label}</span>
                        <span className="mt-0.5 block text-xs text-slate-500">{link.desc}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Desktop account */}
          <div className="hidden items-center gap-5 lg:flex">
            {!loading && (
              user ? (
                <>
                  <Link href="/me/inbox" className="relative text-slate-600 transition-colors hover:text-brand-navy" aria-label="Messages">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    {unreadCount > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-green px-1 text-[9px] font-semibold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </Link>
                  {portalLink && (
                    <Link href={portalLink.href} className="text-[13.5px] font-medium text-brand-navy hover:text-brand-green">
                      {portalLink.label}
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="rounded-lg border border-slate-300 px-3.5 py-2 text-[13px] font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
                  >
                    Déconnexion
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="text-[13.5px] font-medium text-slate-600 hover:text-brand-navy">
                    Connexion
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-lg bg-brand-navy px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-brand-navy-dark"
                  >
                    Créer un compte
                  </Link>
                </>
              )
            )}
          </div>

          {/* Mobile toggle */}
          <button
            className="-mr-2 rounded-md p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 pb-6 pt-2 lg:hidden">
          <div className="divide-y divide-slate-100">
            {PRIMARY_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center justify-between py-3.5 text-[15px] font-medium ${isActive(link.href) ? 'text-brand-navy' : 'text-slate-700'}`}
              >
                {link.label}
                <svg className="h-4 w-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            ))}
          </div>
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Services</p>
          <div className="mt-2 grid grid-cols-2 gap-x-4">
            {MORE_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`py-2 text-sm ${isActive(link.href) ? 'font-medium text-brand-navy' : 'text-slate-600'}`}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-6 border-t border-slate-200 pt-5">
            {user ? (
              <div className="space-y-1">
                <Link href="/me/inbox" className="flex items-center gap-2 py-2 text-sm font-medium text-slate-700">
                  Messages
                  {unreadCount > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-green px-1 text-[9px] font-semibold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  )}
                </Link>
                {portalLink && (
                  <Link href={portalLink.href} className="block py-2 text-sm font-semibold text-brand-navy">{portalLink.label}</Link>
                )}
                <button onClick={handleLogout} className="block py-2 text-sm text-slate-500">Déconnexion</button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link href="/login" className="rounded-lg border border-slate-300 py-3 text-center text-sm font-medium text-slate-700">
                  Connexion
                </Link>
                <Link href="/register" className="rounded-lg bg-brand-navy py-3 text-center text-sm font-semibold text-white">
                  Créer un compte
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
