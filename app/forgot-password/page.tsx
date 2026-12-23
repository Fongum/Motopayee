import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { languageAlternates } from '@/i18n/server';
import Navbar from '../(components)/Navbar';
import Footer from '../(components)/Footer';
import ForgotPasswordForm from './ForgotPasswordForm';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('PasswordPage');
  return {
    title: t('metaTitle'),
    alternates: await languageAlternates('/forgot-password'),
  };
}

export default function ForgotPasswordPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-[80vh] flex items-center justify-center px-4 py-16 bg-slate-50">
        <ForgotPasswordForm />
      </main>
      <Footer />
    </>
  );
}
