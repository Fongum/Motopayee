import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { languageAlternates } from '@/i18n/server';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import LoginForm from './LoginForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('LoginPage');
  return {
    title: t('metaTitle'),
    alternates: await languageAlternates('/login'),
  };
}

export default function LoginPage() {
  const t = useTranslations('LoginPage');
  return (
    <>
      <Navbar />
      <main className="min-h-[80vh] flex items-center justify-center px-4 py-16 bg-slate-50">
        <Suspense fallback={<div className="animate-pulse text-slate-400">{t('loading')}</div>}>
          <LoginForm />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
