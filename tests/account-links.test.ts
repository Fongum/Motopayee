import { describe, it, expect } from 'vitest';
import { currentAccountLink } from '@/lib/account-links';

const links = ['/me/listings', '/me/listings/new', '/me/hire-listings'].map((href) => ({ href, label: href }));

describe('currentAccountLink', () => {
  it.each([
    ['/me/listings', '/me/listings'],
    ['/me/listings/new', '/me/listings/new'],
    ['/me/listings/abc/analytics', '/me/listings'],
    ['/me/hire-listings', '/me/hire-listings'],
    ['/me/listings-old', undefined],
    ['/me/reviews', undefined],
  ])('%s belongs to %s', (pathname, href) => {
    expect(currentAccountLink(links, pathname)?.href).toBe(href);
  });
});
