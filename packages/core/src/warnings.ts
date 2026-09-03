/**
 * What the parser had to repair, recorded rather than hidden.
 *
 * A feed that needs repairing is the normal case, not the exception, so repairing silently would mean nobody ever
 * learns what the ecosystem actually serves. Every rule in spec section 4.1 adds a warning when it fires; the
 * corpus suite snapshots them, so a change in warnings is a change in behaviour and shows up in review.
 *
 * Codes are never reused or renumbered. Adding a rule adds a code.
 */

export const WARNING_CODES = [
  /** The body needed JSON5 - trailing commas or comments - to parse at all. */
  'json5',
  /** The feed claimed a `sourceURL` that is not where we fetched it from. */
  'source-url-mismatch',
  /** One version synthesised from the legacy top-level keys. */
  'legacy-version',
  /** Both the legacy keys and `versions[]` were present; `versions[]` won. */
  'legacy-and-versions',
  /** `permissions: [{type, usageDescription}]` mapped into `appPermissions`. */
  'legacy-permissions',
  /** `screenshotURLs: [string]` mapped into `screenshots`. */
  'legacy-screenshots',
  /** `screenshots` arrived as strings, a mixed array, or an `{iphone, ipad}` dictionary. */
  'screenshot-shape',
  /** `marketplaceID` was a number. */
  'marketplace-id-number',
  /** `size` was a string. */
  'size-string',
  /** `tintColor` had no leading hash. */
  'tint-no-hash',
  /** A date needed the tolerant parser. */
  'date-format',
  /** A `bundleIdentifier` appeared more than once in one feed; the first was kept. */
  'duplicate-bundle',
  /** A category was capitalised, misspelled, or not in the documented set. */
  'category',
  /** Undocumented localisation keys were moved into the `localized` bag. */
  'localized-keys',
  /** A key nothing knows about was dropped. One warning per distinct key, not per occurrence. */
  'unknown-key',
  /** The bundle identifier arrived under `bundleID` rather than `bundleIdentifier`. */
  'bundle-id-spelling',
  /** An entry could not be made into an app at all and was dropped. */
  'unusable-app'
] as const

export type WarningCode = (typeof WARNING_CODES)[number]

export interface Warning {
  code: WarningCode
  /** What specifically - the unknown key's name, the value that could not be read. */
  detail?: string
  /** A JSON pointer into the raw feed, so a maintainer can find it. */
  path?: string
}

export interface WarningCollector {
  add(code: WarningCode, options?: { detail?: string; path?: string }): void
  list(): Warning[]
}

/**
 * Collects warnings in the order they were raised, de-duplicated by code, detail and path together.
 *
 * De-duplication is what keeps the largest feed in the corpus, with 8857 entries, from producing 8857 identical
 * `size-string` warnings, while still reporting each distinct unknown key once.
 */
export function createWarnings(): WarningCollector {
  const seen = new Set<string>()
  const warnings: Warning[] = []

  return {
    add(code, options = {}) {
      const key = `${code} ${options.detail ?? ''} ${options.path ?? ''}`
      if (seen.has(key)) {
        return
      }
      seen.add(key)

      const warning: Warning = { code }
      if (options.detail !== undefined) {
        warning.detail = options.detail
      }
      if (options.path !== undefined) {
        warning.path = options.path
      }
      warnings.push(warning)
    },
    list() {
      return [...warnings]
    }
  }
}
