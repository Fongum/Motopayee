import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import './globals.css';
import WhatsAppFloatingSupport from './(components)/WhatsAppFloatingSupport';
import ComparisonBar from './(components)/ComparisonBar';
import InstallPrompt from './(components)/InstallPrompt';
import ServiceWorkerRegistration from './(components)/ServiceWorkerRegistration';
import { SITE_URL } from '@/lib/site';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Meta');
  const locale = await getLocale();
  return {
    title: { default: t('title'), template: '%s | MotoPayee' },
    description: t('description'),
    keywords: ['voiture Cameroun', 'achat véhicule Douala', 'financement auto Yaoundé', 'marketplace automobile', 'MotoPayee'],
    authors: [{ name: 'MotoPayee' }],
    creator: 'MotoPayee',
    metadataBase: new URL(SITE_URL),
    openGraph: {
      type: 'website',
      locale: locale === 'en' ? 'en_CM' : 'fr_CM',
      siteName: 'MotoPayee',
      title: t('ogTitle'),
      description: t('ogDescription'),
      images: [{ url: '/og.jpg', width: 1200, height: 630, alt: t('ogTitle') }],
    },
    twitter: { card: 'summary_large_image', title: t('ogTitle'), description: t('ogDescription') },
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  // Text used only by server components stays out of the browser download.
  const clientMessages = Object.fromEntries(
    Object.entries(await getMessages()).filter(([ns]) => !/^(Home|Meta)$|Page$/.test(ns)),
  );

  return (
    <html lang={locale}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0a1a3a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="MotoPayee" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white text-gray-900`}>
        <NextIntlClientProvider messages={clientMessages}>
          {children}
          <WhatsAppFloatingSupport />
          <ComparisonBar />
          <InstallPrompt />
          <ServiceWorkerRegistration />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
