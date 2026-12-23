'use client';

import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { findApiError } from '@/lib/api-errors';

/**
 * `apiError(data.error, t('somethingFailed'))`: the API's error in the reader's
 * language. Text we do not know (a database message, say) gives the fallback.
 */
export function useApiError() {
  const t = useTranslations('ApiErrors');
  return useCallback(
    (error: unknown, fallback: string): string => {
      const found = findApiError(error);
      if (!found) return fallback;
      return t(found.key as 'tryAgain', { value: found.value ?? '' });
    },
    [t],
  );
}
