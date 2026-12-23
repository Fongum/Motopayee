import type fr from '../messages/fr.json';
import type { AppLocale } from './routing';

// Makes a mistyped or missing message key a type error.
declare module 'next-intl' {
  interface AppConfig {
    Locale: AppLocale;
    Messages: typeof fr;
  }
}
