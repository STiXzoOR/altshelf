import type { Locale } from '@/i18n/routing'

/**
 * Each locale's name in itself — what the footer's locale row says, as `apps.apple.com`'s reads "Español (México)"
 * and "Français (France)" whatever storefront it is on. A language's own name is not translated, which is why
 * this is a table rather than a catalogue entry.
 */
export const LOCALE_NAMES: Record<Locale, string> = {
  'en-GB': 'English (UK)',
  de: 'Deutsch'
}
