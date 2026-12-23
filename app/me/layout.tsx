import LanguageSwitch from '@/app/(components)/LanguageSwitch';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser } from '@/lib/auth/server';
import Link from '@/i18n/Link';
import AccountMenu from './AccountMenu';

export default async function MeLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('AccountPage');
  const user = await getCurrentUser();
  if (!user) {
    redirect(await localePath('/login'));
  }

  const sellerLinks = [
    { href: '/me/listings', label: t('myListings') },
    { href: '/me/listings/new', label: t('newListing') },
    ...(user.role === 'seller_dealer'
      ? [{ href: '/me/listings/bulk', label: t('bulkUpload') }]
      : []),
  ];

  const navLinks = user.role === 'buyer'
    ? [
        { href: '/me/inbox', label: t('messages') },
        { href: '/me/applications', label: t('myApplications') },
        { href: '/me/import-requests', label: t('myImports') },
        { href: '/me/import-orders', label: t('importOrders') },
        { href: '/me/hire-bookings', label: t('myRentals') },
        { href: '/me/favourites', label: t('myFavourites') },
        { href: '/me/saved-searches', label: t('savedSearches') },
        { href: '/me/reviews', label: t('myReviews') },
        { href: '/me/referrals', label: t('referrals') },
      ]
    : [
        { href: '/me/inbox', label: t('messages') },
        ...sellerLinks,
        { href: '/me/hire-listings', label: t('myRentalVehicles') },
        { href: '/me/hire-listings/new', label: t('newRental') },
        { href: '/me/hire-bookings', label: t('bookings') },
        { href: '/me/saved-searches', label: t('savedSearches') },
        { href: '/me/reviews', label: t('myReviews') },
        { href: '/me/referrals', label: t('referrals') },
        ...(user.role === 'seller_dealer' ? [{ href: '/me/dealer', label: t('dashboard') }] : []),
      ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/" className="text-lg font-bold text-blue-600">MotoPayee</Link>
          <div className="flex items-center gap-4">
            <LanguageSwitch signedIn />
            <span className="hidden text-sm text-gray-600 sm:inline">{user.name ?? user.email}</span>
            <form action="/api/auth/logout" method="POST">
              <button type="submit" className="text-sm text-gray-400 hover:text-gray-600">{t('logOut')}</button>
            </form>
          </div>
        </div>
        <AccountMenu links={navLinks} />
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
