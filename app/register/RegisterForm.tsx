'use client';

import { useApiError } from '@/i18n/useApiError';
import { useTranslations } from 'next-intl';
import LegalNote from '../(components)/LegalNote';
import { useState } from 'react';
import Link from '@/i18n/Link';
import { useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import type { Role } from '@/lib/types';

const ROLE_VALUES = ['buyer', 'seller_individual', 'seller_dealer', 'mfi_partner'];

export default function RegisterForm() {
  const t = useTranslations('RegisterForm');
  const apiError = useApiError();
  const ROLES: { value: Role; label: string }[] = [
    { value: 'buyer', label: t('buyerIWantToFinance') },
    { value: 'seller_individual', label: t('privateSellerIWantTo') },
    { value: 'seller_dealer', label: t('dealerIManageAStock') },
  ];
  const MFI_ROLE: { value: Role; label: string } = {
    value: 'mfi_partner',
    label: t('mfiPartnerIHandleFinancing'),
  };
  const router = useRouter();
  const locale = useLocale();
  const searchParams = useSearchParams();
  const requestedRole = searchParams.get('role');
  const defaultRole = (requestedRole && ROLE_VALUES.includes(requestedRole) ? requestedRole : 'buyer') as Role;
  const refCode = searchParams.get('ref') ?? '';
  const inviteEmail = searchParams.get('email') ?? '';
  const roleOptions = defaultRole === 'mfi_partner' ? [...ROLES, MFI_ROLE] : ROLES;

  const [name, setName] = useState('');
  const [email, setEmail] = useState(inviteEmail);
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>(defaultRole);
  const [referralCode, setReferralCode] = useState(refCode);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role, language: locale }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(apiError(data.error, t('signupFailed')));
      setLoading(false);
      return;
    }

    // Apply referral code if provided
    if (referralCode.trim()) {
      await fetch('/api/referrals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referral_code: referralCode.trim() }),
      }).catch(() => {});
    }

    if (role === 'mfi_partner') {
      // A full load: the partner portal has its own language setting.
      window.location.assign('/mfi');
      return;
    }
    router.push('/onboarding');
    router.refresh();
  }

  return (
    <div className="w-full max-w-md">
      <div className="bg-white border border-slate-200 rounded-xl shadow-card p-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-2">{t('createAnAccount')}</h1>
        <p className="text-slate-500 text-sm mb-8">{t('joinMotopayeeForFree')}</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('fullName')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition"
              placeholder="Jean Dupont"
            />
          </div>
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
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('password')}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition"
              placeholder={t('atLeast8Characters')}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('iAmA')}</label>
            <div className="space-y-2">
              {roleOptions.map((r) => (
                <label key={r.value} className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value={r.value}
                    checked={role === r.value}
                    onChange={() => setRole(r.value)}
                    className="mt-0.5 accent-brand-green"
                  />
                  <span className="text-sm text-slate-700">{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('referralCode')} <span className="text-slate-400 font-normal">{t('optional')}</span></label>
            <input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-green/40 focus:border-brand-green transition uppercase tracking-wider"
              placeholder="MP-XXXXXX"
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
            {loading ? t('creating') : t('createMyAccount')}
          </button>
          <LegalNote kind="account" />
        </form>

        <p className="text-sm text-slate-500 text-center mt-6">
          {t('alreadyHaveAnAccount')}
          <Link href="/login" className="text-brand-navy hover:text-brand-green font-semibold transition-colors">
            {t('logIn')}
          </Link>
        </p>
      </div>
    </div>
  );
}
