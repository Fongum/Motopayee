import { statusLabel } from '@/lib/status-label';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { localePath } from '@/i18n/server';
import { getCurrentUser, supabaseAdmin } from '@/lib/auth/server';
import type { Metadata } from 'next';
import SavedSearchActions from './SavedSearchActions';
import Link from '@/i18n/Link';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AccountPage');
  return { title: t('savedSearches') };
}

export default async function SavedSearchesPage() {
  const status = await getTranslations('Status');
  const t = await getTranslations('AccountPage');
  const NOTIFY_FR: Record<string, string> = {
    none: t('none'),
    sms: 'SMS',
    whatsapp: 'WhatsApp',
  };
  const user = await getCurrentUser();
  if (!user) redirect(await localePath('/login'));

  const { data } = await supabaseAdmin
    .from('saved_searches')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const searches = data ?? [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">{t('savedSearches')}</h1>
        <Link href="/listings" className="text-sm text-[#1a3a6b] hover:underline">{t('browseListings')}</Link>
      </div>

      {searches.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-200">
          <p className="text-gray-500 mb-2">{t('noSavedSearches')}</p>
          <p className="text-sm text-gray-400">
            {t('useTheSaveThisSearch')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {searches.map((s) => {
            const filters = s.filters as Record<string, string>;
            const filterSummary = Object.entries(filters)
              .filter(([k]) => k !== 'sort' && k !== 'page')
              .map(([k, v]) => `${statusLabel(status, 'filter', k)} : ${v}`)
              .join(', ');
            const searchUrl = `/${s.search_type === 'hire' ? 'hire' : 'listings'}?${new URLSearchParams(filters).toString()}`;

            return (
              <div key={s.id} className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <Link href={searchUrl} className="font-bold text-sm text-[#1a3a6b] hover:text-[#3d9e3d]">
                      {s.label}
                    </Link>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {s.search_type === 'hire' ? t('rental') : t('buy')} · {filterSummary || t('allFilters')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">
                      {t('other9', { lastmatchcount: s.last_match_count })}
                    </p>
                    <p className="text-[10px] text-gray-300">
                      {t('notification', { notifyvia: NOTIFY_FR[s.notify_via] ?? s.notify_via })}
                    </p>
                  </div>
                </div>
                <SavedSearchActions searchId={s.id} active={s.active} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
