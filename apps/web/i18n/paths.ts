import { routing } from './routing.ts'

/**
 * A path with the locale's prefix, for the one place `Link` cannot own it: a form's `action`.
 *
 * `routing` hides the default locale's prefix (§18.1) and shows every other one, and this says the same thing in
 * a string. It is deliberately the only hand-built prefix in the app; every `href` goes through `Link`.
 */
export function localePath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`
}
