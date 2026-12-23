import type { ComponentProps } from 'react';
import NextLink from 'next/link';
import { LocaleLink } from './navigation';
import { isStaffPath } from './routing';

/** Drop-in for next/link that keeps English visitors under /en. */
export default function Link(props: ComponentProps<typeof LocaleLink>) {
  if (typeof props.href === 'string' && isStaffPath(props.href)) {
    // Staff areas have no /en address.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { locale, ...rest } = props;
    return <NextLink {...rest} />;
  }
  return <LocaleLink {...props} />;
}
