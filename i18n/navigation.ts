import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/**
 * Language-aware versions of the Next.js navigation helpers: an English visitor
 * stays under /en. For links use '@/i18n/Link', which also handles staff paths.
 */
export const { Link: LocaleLink, useRouter, usePathname } = createNavigation(routing);
