'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import Link from '@/i18n/Link';
import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { login } from '@/lib/auth/client';

export default function LoginForm() {
  const t = useTranslations('LoginForm');
  const apiError = useApiError();
  const router = useRouter();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const justReset = searchParams.get('reset') === 'success';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password, locale);
    if (!result.success) {
      setError(apiError(result.error, t('loginFailed')));
      setLoading(false);
      return;
    }

    // Redirect based on role stored in cookie (read fresh from /api/auth/me)
    const meRes = await fetch('/api/auth/me');
    if (meRes.ok) {
      const { user } = await meRes.json();
      if (user.role === 'buyer') router.push('/me/applications');
      else if (user.role === 'seller_individual' || user.role === 'seller_dealer') router.push('/me/listings');
      else {
        // A full load: staff screens use the worker's saved language, not this page's.
        window.location.assign('/admin/dashboard');
        return;
      }
    } else {
      router.push('/');
    }
    router.refresh();
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-2">{t('logIn')}</h1>
        <p className="text-slate-500 text-sm mb-8">{t('logInToYourMotopayee')}</p>

        {justReset && (
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-green-800 text-sm mb-5">
            {t('passwordUpdatedLogInWith')}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition"
              placeholder={t('emailExample')}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-slate-700">{t('password')}</label>
              <Link href="/forgot-password" className="text-xs font-semibold text-brand-navy hover:text-brand-green transition-colors">
                {t('forgottenYourPassword')}
              </Link>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-green text-white font-semibold py-3 rounded-lg hover:bg-brand-green-dark disabled:opacity-50 transition shadow-sm"
          >
            {loading ? t('loggingIn') : t('logIn2')}
          </button>
        </form>

        <p className="text-sm text-slate-500 text-center mt-6">
          {t('noAccountYet')}
          <Link href="/register" className="text-brand-navy hover:text-brand-green font-semibold transition-colors">
            {t('createAnAccount')}
          </Link>
        </p>
      </div>
    </div>
  );
}
