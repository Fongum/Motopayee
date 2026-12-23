import { getLocale } from 'next-intl/server';
import { localizePath } from './routing';

/** For server redirects: `redirect(await localePath('/login'))`. */
export async function localePath(path: string): Promise<string> {
  return localizePath(path, await getLocale());
}
