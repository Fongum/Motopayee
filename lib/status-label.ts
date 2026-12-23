import fr from '@/messages/fr.json';

type StatusKey = keyof typeof fr.Status;
interface StatusTranslator {
  (key: StatusKey): string;
  has: (key: StatusKey) => boolean;
}

/**
 * A database value (an order status, a document type) in the reader's language.
 * `t` is the translator for the "Status" namespace. A value with no label yet
 * is shown as it is stored rather than breaking the page.
 */
export function statusLabel(t: StatusTranslator, group: string, value: string): string {
  const key = `${group}_${value}` as StatusKey;
  return t.has(key) ? t(key) : value.replace(/_/g, ' ');
}
