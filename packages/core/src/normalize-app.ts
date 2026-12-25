/**
 * The per-app and per-version rules of spec section 4.1.
 *
 * Every rule here maps one observed feed variant onto the canonical shape and records a named warning. Nothing
 * downstream of this module sees a variant, so a conditional about a feed dialect anywhere else is a bug.
 */
import { normalizeCategory } from './categories.ts'
import { parseTint } from './colors.ts'
import { parseFeedDate } from './dates.ts'
import { type Kind, versionKind } from './kinds.ts'
import type { App, Patreon, Permissions, Screenshot, Version } from './schema.ts'
import type { WarningCollector } from './warnings.ts'

export interface NormalizeContext {
  warnings: WarningCollector
}

type Raw = Record<string, unknown>

const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)

const asString = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined)

/** A size no number holds exactly is dropped: it is no size, and the database cannot give it back. */
const exactSize = (value: number): number | undefined => (Number.isSafeInteger(value) ? value : undefined)

/** A size may arrive as a number or as a string of digits; anything else is dropped. */
function normalizeSize(value: unknown, context: NormalizeContext, path: string): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return exactSize(Math.max(0, Math.trunc(value)))
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    context.warnings.add('size-string', { path })
    return exactSize(Number.parseInt(value.trim(), 10))
  }
  return undefined
}

/** A date is canonicalised to an ISO instant; a value the tolerant parser had to work on is warned about. */
function normalizeDate(value: unknown, context: NormalizeContext, path: string): string | undefined {
  const parsed = parseFeedDate(value)
  if (parsed === null) {
    return undefined
  }
  const iso = parsed.toISOString()
  if (value !== iso) {
    context.warnings.add('date-format', { path })
  }
  return iso
}

function normalizeTintValue(value: unknown, context: NormalizeContext, path: string): string | undefined {
  const parsed = parseTint(value)
  if (parsed === null) {
    return undefined
  }
  if (typeof value === 'string' && !value.trim().startsWith('#')) {
    context.warnings.add('tint-no-hash', { path })
  }
  return parsed
}

const VERSION_KEYS = new Set([
  'version',
  'date',
  'downloadURL',
  'size',
  'localizedDescription',
  'minOSVersion',
  'maxOSVersion',
  'buildVersion',
  'sha256',
  'assetURLs',
  'marketplaceID',
  'kind'
])

/**
 * A marketplace identifier as text. An empty one is none, because it says nothing of the app's kind, and Feather reads it
 * so too. AltStore and SideStore do not: they ask only whether the key is there, and take an empty one for an identifier.
 */
function normalizeMarketplaceID(value: unknown, context: NormalizeContext, path: string): string | undefined {
  if (typeof value === 'number') {
    context.warnings.add('marketplace-id-number', { path: `${path}/marketplaceID` })
    return String(value)
  }
  return asString(asString(value)?.trim())
}

/** What a version says of its own kind. The predecessor spelled PAL "adp". */
function normalizeKind(value: unknown, context: NormalizeContext): Kind | undefined {
  const kind = versionKind({ kind: value })
  if (kind === null && value !== undefined) {
    context.warnings.add('unknown-key', { detail: 'kind' })
  }
  return kind ?? undefined
}

function normalizeVersion(raw: unknown, context: NormalizeContext, path: string): Version | undefined {
  if (!isObject(raw)) {
    return undefined
  }

  const version = asString(raw['version'])
  const downloadURL = asString(raw['downloadURL'])
  const date = normalizeDate(raw['date'], context, `${path}/date`)
  const size = normalizeSize(raw['size'], context, `${path}/size`)

  if (version === undefined || downloadURL === undefined || date === undefined) {
    return undefined
  }

  for (const key of Object.keys(raw)) {
    if (!VERSION_KEYS.has(key)) {
      context.warnings.add('unknown-key', { detail: key })
    }
  }

  const result: Version = { version, date, downloadURL, size: size ?? 0 }

  const description = asString(raw['localizedDescription'])
  if (description !== undefined) {
    result.localizedDescription = description
  }
  const minOS = asString(raw['minOSVersion'])
  if (minOS !== undefined) {
    result.minOSVersion = minOS
  }
  const maxOS = asString(raw['maxOSVersion'])
  if (maxOS !== undefined) {
    result.maxOSVersion = maxOS
  }
  const build = asString(raw['buildVersion'])
  if (build !== undefined) {
    result.buildVersion = build
  }
  const sha = asString(raw['sha256'])
  if (sha !== undefined) {
    result.sha256 = sha
  }
  const marketplaceID = normalizeMarketplaceID(raw['marketplaceID'], context, path)
  if (marketplaceID !== undefined) {
    result.marketplaceID = marketplaceID
  }
  const kind = normalizeKind(raw['kind'], context)
  if (kind !== undefined) {
    result.kind = kind
  }

  if (isObject(raw['assetURLs'])) {
    const assets: Record<string, string> = {}
    for (const [name, url] of Object.entries(raw['assetURLs'])) {
      const text = asString(url)
      if (text !== undefined) {
        assets[name] = text
      }
    }
    if (Object.keys(assets).length > 0) {
      result.assetURLs = assets
    }
  }

  return result
}

/**
 * Builds the versions list, applying the legacy rules.
 *
 * The legacy shape is the common one: 16,263 apps in the 2026-09-02 corpus carry top-level `version` keys against
 * 877 with a `versions[]` array.
 */
function normalizeVersions(raw: Raw, context: NormalizeContext, path: string): Version[] {
  const hasLegacy = raw['version'] !== undefined || raw['downloadURL'] !== undefined
  const list = raw['versions']

  if (Array.isArray(list)) {
    if (hasLegacy) {
      context.warnings.add('legacy-and-versions', { path })
    }
    return list
      .map((entry, index) => normalizeVersion(entry, context, `${path}/versions/${index}`))
      .filter((entry): entry is Version => entry !== undefined)
  }

  if (!hasLegacy) {
    return []
  }

  context.warnings.add('legacy-version', { path })
  const synthesised = normalizeVersion(
    {
      version: raw['version'],
      date: raw['versionDate'],
      downloadURL: raw['downloadURL'],
      size: raw['size'],
      localizedDescription: raw['versionDescription'],
      minOSVersion: raw['minOSVersion'],
      maxOSVersion: raw['maxOSVersion']
    },
    context,
    path
  )

  return synthesised === undefined ? [] : [synthesised]
}

/**
 * Screenshots arrive in five observed shapes: `screenshotURLs: [string]` (931 apps), a `{iphone, ipad}` dictionary
 * (160), an array of strings (72), an array of objects (25), and a mixed array (3). All become `Screenshot[]`.
 */
function normalizeScreenshots(raw: Raw, context: NormalizeContext, path: string): Screenshot[] {
  const one = (entry: unknown, device: Screenshot['device']): Screenshot | undefined => {
    const url =
      typeof entry === 'string' ? entry : isObject(entry) ? asString(entry['imageURL'] ?? entry['url']) : undefined
    if (url === undefined) {
      return undefined
    }

    const shot: Screenshot = { device, url }
    if (isObject(entry)) {
      const width = entry['width']
      const height = entry['height']
      if (typeof width === 'number' && Number.isInteger(width) && width > 0) {
        shot.width = width
      }
      if (typeof height === 'number' && Number.isInteger(height) && height > 0) {
        shot.height = height
      }
    }
    return shot
  }

  const list = (entries: unknown, device: Screenshot['device']): Screenshot[] =>
    Array.isArray(entries)
      ? entries.map((entry) => one(entry, device)).filter((shot): shot is Screenshot => shot !== undefined)
      : []

  const screenshots = raw['screenshots']

  if (isObject(screenshots)) {
    context.warnings.add('screenshot-shape', { path })
    return [...list(screenshots['iphone'], 'iphone'), ...list(screenshots['ipad'], 'ipad')]
  }

  if (Array.isArray(screenshots)) {
    if (screenshots.some((entry) => typeof entry === 'string')) {
      context.warnings.add('screenshot-shape', { path })
    }
    return list(screenshots, 'iphone')
  }

  if (Array.isArray(raw['screenshotURLs'])) {
    context.warnings.add('legacy-screenshots', { path })
    return list(raw['screenshotURLs'], 'iphone')
  }

  return []
}

/** A privacy key is one of Apple's `NS…UsageDescription` keys; everything else in the list is an entitlement. */
const isPrivacyKey = (key: string): boolean => key.startsWith('NS') && key.endsWith('UsageDescription')

/**
 * `appPermissions: {entitlements, privacy}` is canonical. The legacy form is a flat
 * `permissions: [{type, usageDescription}]` array, which 48 apps still use.
 */
function normalizePermissions(raw: Raw, context: NormalizeContext, path: string): Permissions | undefined {
  const canonical = raw['appPermissions']
  if (isObject(canonical)) {
    const entitlements = Array.isArray(canonical['entitlements'])
      ? canonical['entitlements'].flatMap((entry) => {
          const name = typeof entry === 'string' ? entry : isObject(entry) ? asString(entry['name']) : undefined
          return name === undefined ? [] : [name]
        })
      : []

    const privacy: Record<string, string> = {}
    if (isObject(canonical['privacy'])) {
      for (const [key, value] of Object.entries(canonical['privacy'])) {
        const text = asString(value)
        if (text !== undefined) {
          privacy[key] = text
        }
      }
    }

    // An explicit empty pair is meaningful: it says this app needs nothing, which is what the validator asks
    // maintainers to declare. Dropping it would turn a deliberate statement into a missing field.
    return { entitlements, privacy }
  }

  const legacy = raw['permissions']
  if (!Array.isArray(legacy) || legacy.length === 0) {
    return undefined
  }

  context.warnings.add('legacy-permissions', { path })
  const entitlements: string[] = []
  const privacy: Record<string, string> = {}

  for (const entry of legacy) {
    if (!isObject(entry)) {
      continue
    }
    const type = asString(entry['type'])
    if (type === undefined) {
      continue
    }
    if (isPrivacyKey(type)) {
      privacy[type] = asString(entry['usageDescription']) ?? ''
    } else {
      entitlements.push(type)
    }
  }

  return { entitlements, privacy }
}

/** The `patreon` object AltStore documents. An empty one is kept: it says the app is for any paying patron. */
function normalizePatreon(raw: unknown): Patreon | undefined {
  if (!isObject(raw)) {
    return undefined
  }

  const patreon: Patreon = {}
  if (typeof raw['pledge'] === 'number' && Number.isFinite(raw['pledge'])) {
    patreon.pledge = raw['pledge']
  }
  const currency = asString(raw['currency'])
  if (currency !== undefined) {
    patreon.currency = currency
  }
  const benefit = asString(raw['benefit'])
  if (benefit !== undefined) {
    patreon.benefit = benefit
  }
  if (Array.isArray(raw['tiers'])) {
    patreon.tiers = raw['tiers'].filter((tier): tier is string => typeof tier === 'string')
  }
  return patreon
}

/** Undocumented localisation keys, inverted from `{key: {locale: text}}` into `{locale: {field: text}}`. */
const LOCALIZED_KEYS: Record<string, string> = {
  localizedDescriptions: 'description',
  _localizedDescriptions: 'description',
  localizedSubtitles: 'subtitle',
  localizedNames: 'name',
  localizedTitles: 'title',
  localizedCaptions: 'caption'
}

export function normalizeLocalized(
  raw: Raw,
  context: NormalizeContext,
  path: string
): Record<string, Record<string, string>> | undefined {
  // A map, because the locales are the feed's own words, and a plain object already answers to some of them.
  const bag = new Map<string, Record<string, string>>()
  let found = false

  for (const [key, field] of Object.entries(LOCALIZED_KEYS)) {
    const value = raw[key]
    if (!isObject(value)) {
      continue
    }
    found = true
    for (const [locale, text] of Object.entries(value)) {
      const asText = asString(text)
      if (asText === undefined) {
        continue
      }
      bag.set(locale, { ...bag.get(locale), [field]: asText })
    }
  }

  if (!found) {
    return undefined
  }
  context.warnings.add('localized-keys', { path })
  return bag.size === 0 ? undefined : Object.fromEntries(bag)
}

const APP_KEYS = new Set([
  'bundleIdentifier',
  'bundleID',
  'name',
  'developerName',
  'subtitle',
  'localizedDescription',
  'iconURL',
  'tintColor',
  'category',
  'screenshots',
  'screenshotURLs',
  'versions',
  'version',
  'versionDate',
  'versionDescription',
  'downloadURL',
  'size',
  'appPermissions',
  'permissions',
  'beta',
  'marketplaceID',
  'website',
  'patreonURL',
  'patreon',
  'minOSVersion',
  'maxOSVersion',
  ...Object.keys(LOCALIZED_KEYS)
])

/**
 * One app, or `undefined` when the entry cannot be an app at all.
 *
 * An entry with no bundle identifier and no name is not an app that needs repairing - it is something else in the
 * `apps` array, and dropping it silently would hide a parser gap.
 */
export function normalizeApp(raw: unknown, context: NormalizeContext, path = ''): App | undefined {
  if (!isObject(raw)) {
    context.warnings.add('unusable-app', { path })
    return undefined
  }

  let bundleIdentifier = asString(raw['bundleIdentifier'])
  if (bundleIdentifier === undefined) {
    bundleIdentifier = asString(raw['bundleID'])
    if (bundleIdentifier !== undefined) {
      context.warnings.add('bundle-id-spelling', { path })
    }
  }

  const trimmed = asString(bundleIdentifier?.trim())
  if (trimmed !== undefined && trimmed !== bundleIdentifier) {
    context.warnings.add('bundle-id-spaces', { path })
  }
  bundleIdentifier = trimmed

  const name = asString(raw['name'])
  if (bundleIdentifier === undefined || name === undefined) {
    context.warnings.add('unusable-app', { path })
    return undefined
  }

  for (const key of Object.keys(raw)) {
    if (!APP_KEYS.has(key)) {
      context.warnings.add('unknown-key', { detail: key })
    }
  }

  const rawCategory = raw['category']
  const category = normalizeCategory(rawCategory)
  if (rawCategory !== undefined && rawCategory !== category) {
    const detail = asString(rawCategory)
    context.warnings.add('category', detail === undefined ? { path } : { detail, path })
  }

  const app: App = {
    bundleIdentifier,
    name,
    category,
    screenshots: normalizeScreenshots(raw, context, path),
    versions: normalizeVersions(raw, context, path)
  }

  const permissions = normalizePermissions(raw, context, path)
  if (permissions !== undefined) {
    app.appPermissions = permissions
  }

  const localized = normalizeLocalized(raw, context, path)
  if (localized !== undefined) {
    app.localized = localized
  }

  const marketplaceID = normalizeMarketplaceID(raw['marketplaceID'], context, path)
  if (marketplaceID !== undefined) {
    app.marketplaceID = marketplaceID
  }
  const developerName = asString(raw['developerName'])
  if (developerName !== undefined) {
    app.developerName = developerName
  }
  const subtitle = asString(raw['subtitle'])
  if (subtitle !== undefined) {
    app.subtitle = subtitle
  }
  const description = asString(raw['localizedDescription'])
  if (description !== undefined) {
    app.localizedDescription = description
  }
  const iconURL = asString(raw['iconURL'])
  if (iconURL !== undefined) {
    app.iconURL = iconURL
  }
  const tint = normalizeTintValue(raw['tintColor'], context, `${path}/tintColor`)
  if (tint !== undefined) {
    app.tintColor = tint
  }
  if (typeof raw['beta'] === 'boolean') {
    app.beta = raw['beta']
  }
  const patreonURL = asString(raw['patreonURL'])
  if (patreonURL !== undefined) {
    app.patreonURL = patreonURL
  }
  const patreon = normalizePatreon(raw['patreon'])
  if (patreon !== undefined) {
    app.patreon = patreon
  }

  return app
}

/**
 * Every app in the feed, with the duplicate rule applied: the first occurrence of a bundle identifier wins.
 *
 * Duplicates inside one feed are common - the largest feed in the corpus has 8857 entries and 784 unique ids.
 */
export function normalizeApps(raw: unknown, context: NormalizeContext): App[] {
  if (!Array.isArray(raw)) {
    return []
  }

  const apps: App[] = []
  const seen = new Set<string>()

  for (const [index, entry] of raw.entries()) {
    const app = normalizeApp(entry, context, `/apps/${index}`)
    if (app === undefined) {
      continue
    }

    if (seen.has(app.bundleIdentifier)) {
      // No per-id detail: the largest feed repeats 500 distinct bundle ids, and one entry per id would put 500
      // near-identical rows in the warnings. The count says how bad it is; the path says where to start looking.
      context.warnings.add('duplicate-bundle', { path: `/apps/${index}` })
      continue
    }
    seen.add(app.bundleIdentifier)
    apps.push(app)
  }

  return apps
}
