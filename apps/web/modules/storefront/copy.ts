/**
 * The words the storefront pages hand to the components.
 *
 * `docs/patterns/localisation.md` puts every string in the caller, so a component never imports a translation
 * runtime and never has to be reopened to be translated. Until milestone 5's `[locale]` segment and message
 * catalogues (§18) there is one caller and one language, and this is it — an object rather than literals scattered
 * through five pages, so the catalogue that replaces it has one file to replace.
 */
import type { Category } from '@altshelf/core/categories'
import type { HealthLabels } from '@/components/storefront/health-dot'
import type { TrustLabels } from '@/components/storefront/trust-badge'

/**
 * What a reviewer decided about who publishes a source. `CONTEXT.md` — Trust.
 *
 * Worded as a claim about the publisher rather than as a grade: "Unverified" says nobody has checked, which is
 * true, where "Untrusted" would say we checked and found something, which is not.
 */
export const TRUST_LABELS: TrustLabels = {
  official: 'Official',
  developer: 'Developer',
  community: 'Community',
  unverified: 'Unverified'
}

/** Whether the last index run could read the feed. Plain words, because this is about a server and not a verdict. */
export const HEALTH_LABELS: HealthLabels = {
  healthy: 'Online',
  degraded: 'Having trouble',
  unreachable: 'Offline'
}

export const FLAG_LABELS = {
  nsfw: 'Sensitive',
  tweaked: 'Tweaked',
  jailbreak: 'Jailbreak'
} as const

export const STORE_LABELS = {
  all: 'All',
  pal: 'PAL',
  classic: 'Classic',
  sidestore: 'SideStore'
} as const

export const APPEARANCE_LABELS = {
  system: 'System',
  light: 'Light',
  dark: 'Dark'
} as const

export const NAV = {
  home: 'Home',
  apps: 'Apps',
  sources: 'Sources',
  news: 'News',
  settings: 'Settings',
  primary: 'Primary',
  sections: 'Sections',
  back: 'Back',
  skip: 'Skip to content'
} as const

export const STOREFRONT = {
  get: 'Get',
  view: 'View',
  install: 'Install',
  seeAll: 'See all',
  featured: 'Featured',
  allApps: 'All apps',
  latestNews: 'Latest news',
  versionHistory: 'Version history',
  screenshots: 'Screenshots',
  preview: 'Preview',
  close: 'Close',
  privacy: 'Privacy and permissions',
  privacyOk: 'Understood',
  storeLabel: 'Store',
  appearanceLabel: 'Appearance',
  addToClient: 'Add this source',
  copyAddress: 'Copy the feed address',
  copied: 'Copied',
  feedLabel: 'Feed',
  reveal: 'Show this artwork',
  report: 'Report this source',
  website: 'Website',
  recommended: 'Recommended',
  availableFrom: 'Also available from',
  footerNote: 'AltShelf lists what third-party sources publish. Every download comes from the publisher.',
  aboutHeading: 'About'
} as const

export const EMPTY = {
  appsTitle: 'No apps yet',
  appsBody: 'This source has published nothing the last index run could read.',
  newsTitle: 'No news yet',
  newsBody: 'This source has not posted an announcement.',
  versionsTitle: 'No version history',
  versionsBody: 'This source lists only the current release.'
} as const

/** The ribbon's terms. Uppercase is a style, so these are written as words. */
export const FACTS = {
  version: 'Version',
  size: 'Size',
  requires: 'Requires',
  updated: 'Updated',
  installs: 'Installs with',
  developer: 'Developer',
  category: 'Category'
} as const

/**
 * The eight categories in the App Store's words.
 *
 * `normalizeCategory` returns the documented slug, which is the right thing to store and the wrong thing to show:
 * `photo-video` on screen is an identifier, and constraint 11 keeps identifiers off the screen. Keyed by `Category`
 * so a ninth category added to `@altshelf/core/categories` fails to type-check until it has words.
 */
export const CATEGORY_LABELS: Record<Category, string> = {
  developer: 'Developer Tools',
  entertainment: 'Entertainment',
  games: 'Games',
  lifestyle: 'Lifestyle',
  other: 'Other',
  'photo-video': 'Photo & Video',
  social: 'Social',
  utilities: 'Utilities'
}

export const SCREENSHOT_LABELS = { iphone: 'iPhone', ipad: 'iPad' } as const
