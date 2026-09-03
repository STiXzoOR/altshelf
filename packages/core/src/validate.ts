/**
 * The maintainer validator.
 *
 * This is advice for someone who publishes a feed, not the parser's tolerance. The parser repairs almost anything;
 * this says what a well-formed feed looks like, and it is what `altshelf validate` prints and what the registry
 * workflow comments on a pull request.
 *
 * Codes are the predecessor's, unchanged. They appear in existing output and in old pull request comments, so
 * renumbering one would silently change what an old comment meant. Three codes are deliberately not emitted here
 * and are listed at the bottom with the reason.
 */
import { CATEGORIES } from './categories.ts'
import { versionKind } from './kinds.ts'
import type { App, News, Source } from './schema.ts'
import { appSchema, newsSchema, sourceSchema } from './schema.ts'

export type Severity = 'error' | 'warning'

export interface Diagnostic {
  code: string
  severity: Severity
  message: string
  /** A JSON pointer into the canonical shape. */
  path: string
}

const OS_VERSION = /^\d+(\.\d+){0,2}$/
const OKLCH = /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/

/** AltStore renders only the first five featured apps. */
const FEATURED_SHOWN = 5

class Diagnostics {
  readonly all: Diagnostic[] = []

  error(code: string, path: string, message: string): void {
    this.all.push({ code, severity: 'error', message, path })
  }

  warn(code: string, path: string, message: string): void {
    this.all.push({ code, severity: 'warning', message, path })
  }
}

/** The shape of a zod `safeParse` result, narrowed to what this needs. Named so the callback can be read. */
interface ParseOutcome {
  success: boolean
  error?: { issues: { path: PropertyKey[]; message: string }[] }
}

function checkShape(diagnostics: Diagnostics, source: Source, apps: App[], news: News[]): void {
  const report = (result: ParseOutcome, at: string): void => {
    if (result.success) {
      return
    }
    for (const issue of result.error?.issues ?? []) {
      diagnostics.error('E01', `${at}/${issue.path.join('/')}`, issue.message)
    }
  }

  report(sourceSchema.safeParse(source), '')
  apps.forEach((app, index) => report(appSchema.safeParse(app), `/apps/${index}`))
  news.forEach((item, index) => report(newsSchema.safeParse(item), `/news/${index}`))
}

function checkIdentity(diagnostics: Diagnostics, source: Source, apps: App[], news: News[]): void {
  const seenApps = new Set<string>()
  apps.forEach((app, index) => {
    if (seenApps.has(app.bundleIdentifier)) {
      diagnostics.error(
        'E03',
        `/apps/${index}/bundleIdentifier`,
        `duplicate bundleIdentifier "${app.bundleIdentifier}"`
      )
    }
    seenApps.add(app.bundleIdentifier)
  })

  const seenNews = new Set<string>()
  news.forEach((item, index) => {
    if (seenNews.has(item.identifier)) {
      diagnostics.error('E04', `/news/${index}/identifier`, `duplicate news identifier "${item.identifier}"`)
    }
    seenNews.add(item.identifier)
  })

  const featured = source.featuredApps ?? []
  featured.forEach((id, index) => {
    if (!seenApps.has(id)) {
      diagnostics.error('E05', `/featuredApps/${index}`, `featured app "${id}" is not in this source`)
    }
  })
  if (featured.length > FEATURED_SHOWN) {
    diagnostics.warn(
      'W02',
      '/featuredApps',
      `AltStore shows only the first ${FEATURED_SHOWN} of ${featured.length} featured apps`
    )
  }

  news.forEach((item, index) => {
    if (item.appID !== undefined && !seenApps.has(item.appID)) {
      diagnostics.warn('W06', `/news/${index}/appID`, `appID "${item.appID}" is not an app in this source`)
    }
  })
}

function checkUrlsAndFormats(diagnostics: Diagnostics, source: Source, apps: App[], news: News[]): void {
  const url = (value: string | undefined, path: string) => {
    if (value !== undefined && !value.startsWith('https://')) {
      diagnostics.error('E06', path, `URLs must use https:// (got ${value})`)
    }
  }
  const tint = (value: string | undefined, path: string) => {
    if (value !== undefined && !OKLCH.test(value)) {
      diagnostics.error('E08', path, `tintColor must be oklch(L C H) after normalisation (got ${value})`)
    }
  }
  const date = (value: string, path: string) => {
    if (!ISO_INSTANT.test(value)) {
      diagnostics.error('E09', path, `date must be an ISO instant (got ${value})`)
    }
  }

  url(source.iconURL, '/iconURL')
  url(source.headerURL, '/headerURL')
  url(source.website, '/website')
  url(source.patreonURL, '/patreonURL')
  tint(source.tintColor, '/tintColor')

  apps.forEach((app, index) => {
    const at = `/apps/${index}`
    url(app.iconURL, `${at}/iconURL`)
    url(app.website, `${at}/website`)
    tint(app.tintColor, `${at}/tintColor`)

    if (!CATEGORIES.includes(app.category)) {
      diagnostics.error('E10', `${at}/category`, `category must be one of ${CATEGORIES.join(', ')}`)
    }

    app.screenshots.forEach((shot, shotIndex) => {
      url(shot.url, `${at}/screenshots/${shotIndex}/url`)
      if (shot.device === 'ipad' && (shot.width === undefined || shot.height === undefined)) {
        diagnostics.error('E13', `${at}/screenshots/${shotIndex}`, 'iPad screenshots need width and height')
      }
    })

    app.versions.forEach((version, versionIndex) => {
      const versionAt = `${at}/versions/${versionIndex}`
      url(version.downloadURL, `${versionAt}/downloadURL`)
      date(version.date, `${versionAt}/date`)
      if (!Number.isInteger(version.size)) {
        diagnostics.error('E12', `${versionAt}/size`, 'size must be a whole number of bytes')
      }
      for (const key of ['minOSVersion', 'maxOSVersion'] as const) {
        const value = version[key]
        if (value !== undefined && !OS_VERSION.test(value)) {
          diagnostics.error('E17', `${versionAt}/${key}`, `${key} must look like 17.4`)
        }
      }
    })
  })

  news.forEach((item, index) => {
    url(item.imageURL, `/news/${index}/imageURL`)
    url(item.url, `/news/${index}/url`)
    tint(item.tintColor, `/news/${index}/tintColor`)
    date(item.date, `/news/${index}/date`)
  })
}

function checkVersions(diagnostics: Diagnostics, apps: App[]): void {
  apps.forEach((app, index) => {
    const at = `/apps/${index}`

    if (app.versions.length === 0) {
      diagnostics.error('E11', `${at}/versions`, 'an app needs at least one version')
      return
    }

    const seen = new Map<string, number>()
    let hasPal = false

    app.versions.forEach((version, versionIndex) => {
      const versionAt = `${at}/versions/${versionIndex}`
      const kind = versionKind(version)

      if (kind === null) {
        diagnostics.error(
          'E14',
          versionAt,
          'cannot tell PAL from IPA: downloadURL should end with manifest.json, / or .ipa, or set "kind"'
        )
      }
      if (kind === 'pal') {
        hasPal = true
      }

      const key = `${version.version}|${version.buildVersion ?? ''}`
      const first = seen.get(key)
      if (first !== undefined) {
        diagnostics.error('E11', versionAt, `duplicate version ${version.version}, also at index ${first}`)
      }
      seen.set(key, versionIndex)

      if (version.maxOSVersion !== undefined) {
        diagnostics.warn('W04', `${versionAt}/maxOSVersion`, 'maxOSVersion hides the app on newer iOS')
      }
      if (version.minOSVersion === undefined) {
        diagnostics.warn('W05', `${versionAt}/minOSVersion`, 'minOSVersion is recommended')
      }
      if (version.localizedDescription === undefined) {
        diagnostics.warn('W05', `${versionAt}/localizedDescription`, 'release notes are recommended')
      }
    })

    const dates = app.versions.map((version) => Date.parse(version.date))
    if (dates.some((value, position) => position > 0 && value > dates[position - 1]!)) {
      diagnostics.warn(
        'W03',
        `${at}/versions`,
        'versions are not in descending date order; AltStore treats index 0 as latest'
      )
    }

    if (hasPal && app.marketplaceID === undefined) {
      diagnostics.error('E18', `${at}/marketplaceID`, 'an app with a PAL version needs marketplaceID')
    }
    if (app.subtitle === undefined) {
      diagnostics.warn('W05', `${at}/subtitle`, 'subtitle is recommended')
    }
    if (app.screenshots.length === 0) {
      diagnostics.warn('W05', `${at}/screenshots`, 'screenshots are recommended')
    }

    const permissions = app.appPermissions
    if (permissions === undefined) {
      diagnostics.warn('W07', `${at}/appPermissions`, 'appPermissions missing; the AltStore docs require them')
    } else {
      if (!Array.isArray(permissions.entitlements)) {
        diagnostics.error('E15', `${at}/appPermissions/entitlements`, 'entitlements must be an array, [] when none')
      }
      if (typeof permissions.privacy !== 'object') {
        diagnostics.error('E15', `${at}/appPermissions/privacy`, 'privacy must be an object, {} when none')
      }
    }
  })
}

/**
 * Every diagnostic for one parsed source, errors and warnings together, in document order.
 *
 * **Codes deliberately not emitted.** E02 (bundleIdentifier must equal its file name), E07 (a relative URL must
 * point into `assets/`) and E16 (upstream configuration) all check the shape of a maintainer's *source tree*, not
 * of a feed. They belong to `altshelf build` and are kept unused here so the numbering never shifts.
 *
 * W01 (unknown key) is not emitted either: the parser already drops unknown keys and records them as warnings, so
 * repeating it here would report the same thing twice in different words.
 */
export function validateSource(source: Source, apps: App[], news: News[] = []): Diagnostic[] {
  const diagnostics = new Diagnostics()

  checkShape(diagnostics, source, apps, news)
  checkIdentity(diagnostics, source, apps, news)
  checkUrlsAndFormats(diagnostics, source, apps, news)
  checkVersions(diagnostics, apps)

  return diagnostics.all
}

/** Convenience for callers that only care whether the feed would be rejected. */
export const hasErrors = (diagnostics: readonly Diagnostic[]): boolean =>
  diagnostics.some((diagnostic) => diagnostic.severity === 'error')
