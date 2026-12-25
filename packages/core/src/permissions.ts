/**
 * Turning iOS permission identifiers into something a person can read.
 *
 * An entitlement key like `com.apple.developer.carplay-audio` is exactly the kind of identifier the design system
 * forbids putting on screen. This maps the ones we know to a name and a sentence, and collapses the ones we do not
 * into a single row rather than printing a wall of reverse-DNS at somebody.
 *
 * The dictionaries are adapted from therealFoxster/altsource-viewer under MIT; see THIRD_PARTY.md.
 */
import { ENTITLEMENTS } from './data/entitlements.ts'
import { PRIVACY } from './data/privacy.ts'

export interface EntitlementDescription {
  key: string
  name: string
  description: string
  icon: string
  /** False when the key is not in the dictionary, which is what drives the collapse below. */
  known: boolean
}

export interface PrivacyDescription {
  key: string
  name: string
  /** The app's own usage description - the sentence Apple makes the developer write. */
  description: string
  icon: string
}

const UNKNOWN_ENTITLEMENT = 'No description is available for this entitlement.'

/** `NSCameraUsageDescription` becomes `Camera`. */
function humanize(key: string): string {
  return key
    .replace(/^NS/, '')
    .replace(/UsageDescription$/, '')
    .replaceAll(/([a-z])([A-Z])/g, '$1 $2')
    .trim()
}

export function describeEntitlement(key: string): EntitlementDescription {
  const entry = Object.hasOwn(ENTITLEMENTS, key) ? ENTITLEMENTS[key] : undefined
  return {
    key,
    name: entry?.name ?? key,
    description: entry?.description ?? UNKNOWN_ENTITLEMENT,
    icon: entry?.icon ?? 'Shield01Icon',
    known: entry !== undefined
  }
}

export function describePrivacyKey(key: string, usageDescription: string): PrivacyDescription {
  const entry = Object.hasOwn(PRIVACY, key) ? PRIVACY[key] : undefined
  return {
    key,
    name: entry?.name ?? humanize(key),
    description: usageDescription,
    icon: entry?.icon ?? 'SquareLock02Icon'
  }
}

export interface CollapsedEntitlement extends EntitlementDescription {
  /** True for the single synthesised row that stands in for every unrecognised key. */
  collapsed?: boolean
}

/**
 * The entitlement rows to render: every recognised key on its own, and all the unrecognised ones behind one row.
 *
 * Most apps carry a handful of system entitlements nobody outside Apple can explain. Listing them individually
 * fills the screen with identifiers and buries the three that a person might actually care about.
 */
export function collapseEntitlements(keys: readonly string[]): CollapsedEntitlement[] {
  const described = keys.map(describeEntitlement)
  const known = described.filter((entry) => entry.known)
  const unknown = described.filter((entry) => !entry.known)

  if (unknown.length === 0) {
    return known
  }

  return [
    ...known,
    {
      key: 'system',
      name: `${unknown.length} ${known.length > 0 ? 'more ' : ''}system entitlement${unknown.length > 1 ? 's' : ''}`,
      description: unknown.map((entry) => entry.key).join('\n'),
      icon: 'Shield01Icon',
      known: false,
      collapsed: true
    }
  ]
}
