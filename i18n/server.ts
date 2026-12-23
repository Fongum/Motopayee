import { getLocale } from 'next-intl/server';
import { localizePath } from './routing';

/** For server redirects: `redirect(await localePath('/login'))`. */
export async function localePath(path: string): Promise<string> {
  return localizePath(path, await getLocale());
}

/** Tells search engines where the French and English versions of a page live. */
export async function languageAlternates(path: string) {
  return {
    canonical: await localePath(path),
    languages: { fr: path, en: localizePath(path, 'en'), 'x-default': path },
  };
}
