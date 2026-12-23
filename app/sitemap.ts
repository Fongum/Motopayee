import { localizePath } from '@/i18n/routing';
import type { MetadataRoute } from 'next';
import { supabaseAdmin } from '@/lib/auth/server';
import { SITE_URL } from '@/lib/site';
import { LEGAL_READY } from '@/lib/legal/details';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/listings`, lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
    { url: `${baseUrl}/hire`, lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
    { url: `${baseUrl}/rental-partners`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/imports`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.8 },
    { url: `${baseUrl}/inspection`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/trust`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/sell`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/dealers`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/finance-partners`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/apply`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/calculator`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/register`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/login`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.3 },
    ...(LEGAL_READY ? ['/privacy', '/terms'] : []).map((path) => ({ url: `${baseUrl}${path}`, lastModified: new Date(), changeFrequency: 'yearly' as const, priority: 0.3 })),
  ];

  // Published listings
  const { data: listings } = await supabaseAdmin
    .from('listings')
    .select('id, updated_at')
    .eq('status', 'published')
    .order('updated_at', { ascending: false })
    .limit(5000);

  const listingPages: MetadataRoute.Sitemap = (listings ?? []).map((l: Record<string, unknown>) => ({
    url: `${baseUrl}/listings/${l.id as string}`,
    lastModified: new Date(l.updated_at as string),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  // Published hire listings
  const { data: hireListings } = await supabaseAdmin
    .from('hire_listings')
    .select('id, updated_at')
    .eq('status', 'published')
    .order('updated_at', { ascending: false })
    .limit(5000);

  const hirePages: MetadataRoute.Sitemap = (hireListings ?? []).map((l: Record<string, unknown>) => ({
    url: `${baseUrl}/hire/${l.id as string}`,
    lastModified: new Date(l.updated_at as string),
    changeFrequency: 'daily' as const,
    priority: 0.7,
  }));

  // Every page is listed once per language, each entry pointing at both.
  return [...staticPages, ...listingPages, ...hirePages].flatMap((page) => {
    const path = page.url.slice(baseUrl.length);
    const languages = { fr: path === '/' ? baseUrl : page.url, en: `${baseUrl}${localizePath(path, 'en')}` };
    return [
      { ...page, url: languages.fr, alternates: { languages } },
      { ...page, url: languages.en, alternates: { languages } },
    ];
  });
}
