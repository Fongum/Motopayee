import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser } from '@/lib/auth/server';
import Link from '@/i18n/Link';

export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(await localePath('/login'));
  }

  const sellerLinks = [
    { href: '/me/listings', label: 'Mes annonces' },
    { href: '/me/listings/new', label: 'Nouvelle annonce' },
    ...(user.role === 'seller_dealer'
      ? [{ href: '/me/listings/bulk', label: 'Import en lot' }]
      : []),
  ];

  const navLinks = user.role === 'buyer'
    ? [
        { href: '/me/inbox', label: 'Messages' },
        { href: '/me/applications', label: 'Mes demandes' },
        { href: '/me/import-requests', label: 'Mes imports' },
        { href: '/me/import-orders', label: 'Commandes import' },
        { href: '/me/hire-bookings', label: 'Mes locations' },
        { href: '/me/favourites', label: 'Mes favoris' },
        { href: '/me/saved-searches', label: 'Recherches sauvées' },
        { href: '/me/reviews', label: 'Mes avis' },
        { href: '/me/referrals', label: 'Parrainage' },
      ]
    : [
        { href: '/me/inbox', label: 'Messages' },
        ...sellerLinks,
        { href: '/me/hire-listings', label: 'Mes véhicules en location' },
        { href: '/me/hire-listings/new', label: 'Nouvelle location' },
        { href: '/me/hire-bookings', label: 'Réservations' },
        { href: '/me/saved-searches', label: 'Recherches sauvées' },
        { href: '/me/reviews', label: 'Mes avis' },
        { href: '/me/referrals', label: 'Parrainage' },
        ...(user.role === 'seller_dealer' ? [{ href: '/me/dealer', label: 'Tableau de bord' }] : []),
      ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/" className="text-lg font-bold text-blue-600">MotoPayee</Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{user.name ?? user.email}</span>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="text-sm text-gray-400 hover:text-gray-600">Déconnexion</button>
            </form>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8">
        {/* Sidebar */}
        <aside className="w-48 flex-shrink-0 hidden md:block">
          <nav className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-[#3d9e3d]/10 hover:text-[#1a3a6b] transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
