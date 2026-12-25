/**
 * Turning bytes from a stranger's server into the canonical shape.
 *
 * `parseFeed` is pure: no network, no clock, no filesystem, no randomness. Give it the same bytes and the same URL
 * and it returns the same result, which is what lets the corpus suite assert on 217 real feeds and what lets the
 * indexer decide separately when to fetch.
 *
 * It never throws on a variant. Feeds carry byte-order marks, leading whitespace, trailing commas, comments,
 * capitalised categories and half a dozen spellings of the same field; all of that is repaired and recorded as a
 * warning. It throws only when the body is not a feed at all - see `FeedError`.
 */
import JSON5 from 'json5'
import { parseTint } from './colors.ts'
import { parseFeedDate } from './dates.ts'
import { FeedError } from './feed-error.ts'
import { settleKinds } from './kinds.ts'
import { normalizeApps } from './normalize-app.ts'
import type { News, Source } from './schema.ts'
import { normalizeSourceId } from './source-id.ts'
import { createWarnings, type Warning, type WarningCollector } from './warnings.ts'

export interface ParseOptions {
  /** The URL the body was actually fetched from. Identity comes from here, never from the body. */
  url: string
}

export interface ParseResult {
  source: Source
  apps: ReturnType<typeof normalizeApps>
  news: News[]
  warnings: Warning[]
}

type Raw = Record<string, unknown>

const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)

const asString = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined)

/** A bundle identifier that names an app, read as `normalizeApp` reads the app's own: without the spaces around it. */
const asBundleId = (value: unknown): string | undefined => asString(asString(value)?.trim())

/** Strips a UTF-8 byte-order mark, which several feeds carry and `JSON.parse` refuses. */
function decode(input: Uint8Array | string): string {
  const text = typeof input === 'string' ? input : new TextDecoder('utf-8').decode(input)
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

/**
 * Reads the body, tolerating JSON5.
 *
 * Content type is never consulted: 35 of the 170 live feeds surveyed served HTML with status 200, and plenty of
 * working feeds are served as `text/plain`. The body is the only evidence.
 */
function readBody(text: string, url: string, warnings: WarningCollector): unknown {
  const trimmed = text.trim()

  if (trimmed === '') {
    throw new FeedError('empty', url)
  }
  if (trimmed.startsWith('<')) {
    throw new FeedError('html', url)
  }

  try {
    return JSON.parse(trimmed)
  } catch {
    // Four feeds in the survey carry trailing commas that the clients accept, and some carry comments.
  }

  try {
    const parsed: unknown = JSON5.parse(trimmed)
    warnings.add('json5')
    return parsed
  } catch {
    throw new FeedError('not-json', url)
  }
}

const NEWS_KEYS = new Set(['identifier', 'title', 'caption', 'date', 'tintColor', 'imageURL', 'url', 'appID', 'notify'])

function normalizeNews(raw: unknown, warnings: WarningCollector): News[] {
  if (!Array.isArray(raw)) {
    return []
  }

  const items: News[] = []
  for (const [index, entry] of raw.entries()) {
    if (!isObject(entry)) {
      continue
    }

    const identifier = asString(entry['identifier'])
    const title = asString(entry['title'])
    const parsedDate = parseFeedDate(entry['date'])
    if (identifier === undefined || title === undefined || parsedDate === null) {
      continue
    }

    const date = parsedDate.toISOString()
    if (entry['date'] !== date) {
      warnings.add('date-format', { path: `/news/${index}/date` })
    }

    for (const key of Object.keys(entry)) {
      if (!NEWS_KEYS.has(key)) {
        warnings.add('unknown-key', { detail: key })
      }
    }

    const item: News = { identifier, title, date }
    const caption = asString(entry['caption'])
    if (caption !== undefined) {
      item.caption = caption
    }
    const imageURL = asString(entry['imageURL'])
    if (imageURL !== undefined) {
      item.imageURL = imageURL
    }
    const url = asString(entry['url'])
    if (url !== undefined) {
      item.url = url
    }
    const appID = asBundleId(entry['appID'])
    if (appID !== undefined) {
      item.appID = appID
    }
    if (typeof entry['notify'] === 'boolean') {
      item.notify = entry['notify']
    }

    const tint = parseTint(entry['tintColor'])
    if (tint !== null) {
      if (typeof entry['tintColor'] === 'string' && !entry['tintColor'].trim().startsWith('#')) {
        warnings.add('tint-no-hash', { path: `/news/${index}/tintColor` })
      }
      item.tintColor = tint
    }

    items.push(item)
  }

  return items
}

const SOURCE_KEYS = new Set([
  'name',
  'identifier',
  'subtitle',
  'description',
  'iconURL',
  'headerURL',
  'website',
  'patreonURL',
  'tintColor',
  'sourceURL',
  'featuredApps',
  'nsfw',
  'apps',
  'news',
  'userInfo',
  'apiVersion'
])

/**
 * Parses one feed body.
 *
 * @throws {FeedError} when the body is not a feed. A feed that merely needs repairing never throws.
 */
export function parseFeed(input: Uint8Array | string, options: ParseOptions): ParseResult {
  const warnings = createWarnings()
  const raw = readBody(decode(input), options.url, warnings)

  if (!isObject(raw)) {
    throw new FeedError('not-a-feed', options.url)
  }

  const name = asString(raw['name'])
  // A source with neither a name nor an apps array is some other JSON document that happens to be served here.
  if (name === undefined && !Array.isArray(raw['apps'])) {
    throw new FeedError('not-a-feed', options.url)
  }

  for (const key of Object.keys(raw)) {
    if (!SOURCE_KEYS.has(key)) {
      warnings.add('unknown-key', { detail: key })
    }
  }

  // Identity always comes from where we fetched it. A feed naming itself is making a claim, and two feeds in the
  // corpus claim an identifier that belongs to someone else.
  const source: Source = { id: normalizeSourceId(options.url), name: name ?? options.url }

  const claimed = asString(raw['sourceURL'])
  if (claimed !== undefined) {
    source.sourceURL = claimed
    try {
      if (normalizeSourceId(claimed) !== source.id) {
        warnings.add('source-url-mismatch', { detail: claimed })
      }
    } catch {
      warnings.add('source-url-mismatch', { detail: claimed })
    }
  }

  const subtitle = asString(raw['subtitle'])
  if (subtitle !== undefined) {
    source.subtitle = subtitle
  }
  const description = asString(raw['description'])
  if (description !== undefined) {
    source.description = description
  }
  const iconURL = asString(raw['iconURL'])
  if (iconURL !== undefined) {
    source.iconURL = iconURL
  }
  const headerURL = asString(raw['headerURL'])
  if (headerURL !== undefined) {
    source.headerURL = headerURL
  }
  const website = asString(raw['website'])
  if (website !== undefined) {
    source.website = website
  }
  const patreonURL = asString(raw['patreonURL'])
  if (patreonURL !== undefined) {
    source.patreonURL = patreonURL
  }

  if (typeof raw['nsfw'] === 'boolean') {
    source.nsfw = raw['nsfw']
  }

  const tint = parseTint(raw['tintColor'])
  if (tint !== null) {
    if (typeof raw['tintColor'] === 'string' && !raw['tintColor'].trim().startsWith('#')) {
      warnings.add('tint-no-hash', { path: '/tintColor' })
    }
    source.tintColor = tint
  }

  if (Array.isArray(raw['featuredApps'])) {
    const named = raw['featuredApps'].map(asBundleId).filter((bundleId) => bundleId !== undefined)
    const featured = [...new Set(named)]
    if (featured.length > 0) {
      source.featuredApps = featured
    }
  }

  return {
    source,
    apps: settleKinds(normalizeApps(raw['apps'], { warnings })),
    news: normalizeNews(raw['news'], warnings),
    warnings: warnings.list()
  }
}
