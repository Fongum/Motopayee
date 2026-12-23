export interface AccountLink {
  href: string;
  label: string;
}

/**
 * The menu entry for the page being read. A detail page belongs to its list,
 * and the longest match wins: /me/listings/new is "New listing", not "My listings".
 */
export function currentAccountLink(links: AccountLink[], pathname: string): AccountLink | undefined {
  return links
    .filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
