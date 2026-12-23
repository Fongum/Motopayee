import { headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { isAppLocale, LOCALE_HEADER, routing } from './routing';

export default getRequestConfig(async () => {
  // Set by middleware.ts. French public pages never pass through it, so a
  // missing header means French.
  const requested = (await headers()).get(LOCALE_HEADER);
  const locale = isAppLocale(requested) ? requested : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: 'Africa/Douala',
  };
});
