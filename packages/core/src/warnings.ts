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
  'unusable-app',
  /** The bundle identifier had spaces around it. No client can match one, and with them one app is two. */
  'bundle-id-spaces'
] as const

export type WarningCode = (typeof WARNING_CODES)[number]

export interface Warning {
  code: WarningCode
  /** What specifically - the unknown key's name, the value that could not be read. */
  detail?: string
  /** A JSON pointer to the FIRST place this happened, so a maintainer has somewhere to look. */
  path?: string
  /** How many times it happened. Always at least 1. */
  count: number
}

export interface WarningCollector {
  add(code: WarningCode, options?: { detail?: string; path?: string }): void
  list(): Warning[]
}

/**
 * Collects warnings in the order they were raised, one entry per distinct code and detail, counting repeats.
 *
 * Counting rather than listing is not a nicety. Running the parser over the captured corpus produced 23,108
 * `date-format` warnings and 18,661 `legacy-version` warnings, almost all from the single 8,857-entry feed.
 * Carrying one entry per occurrence would put tens of thousands of near-identical rows through the indexer and
 * into the database to say one thing: this feed uses the legacy shape. The first path is kept so a maintainer
 * still has somewhere to look.
 */
export function createWarnings(): WarningCollector {
  const byKey = new Map<string, Warning>()

  return {
    add(code, options = {}) {
      const key = `${code}|${options.detail ?? ''}`
      const existing = byKey.get(key)

      if (existing !== undefined) {
        existing.count += 1
        return
      }

      const warning: Warning = { code, count: 1 }
      if (options.detail !== undefined) {
        warning.detail = options.detail
      }
      if (options.path !== undefined) {
        warning.path = options.path
      }
      byKey.set(key, warning)
    },
    list() {
      return [...byKey.values()].map((warning) => ({ ...warning }))
    }
  }
}
