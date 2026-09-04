/**
 * The eight places the crawler looks, one per row of spec §11.1's table.
 *
 * Every input is the same shape — an origin, a label for the report, and `collect` — and every one reads the
 * network through the injected fetcher, so the crawler opens no socket of its own and every directory answer
 * passes the same refusals a feed does (spec §12). A directory that is down, malformed or empty yields nothing
 * and never throws: one input failing must not cost the run the other seven.
 *
 * What comes back is a candidate, not an entry. An input says where a URL was seen and, when it knows, what the
 * directory called it; trust and flags are a reviewer's.
 */
import { parseFeed } from '@altshelf/core/parse'
import type { Origin } from '@altshelf/registry/schema'
import { normaliseFeedUrl } from '../feed-url.ts'
import type { FetchOutcome } from '../fetcher.ts'
import { type Candidate, normaliseCandidate } from './candidate.ts'

export interface InputDeps {
  /** The indexer's fetcher, or a test's stand-in for it. Headers are for GitHub's API. */
  fetchFeed(url: string, headers?: Record<string, string>): Promise<FetchOutcome>
  /** The App's installation token. Code search refuses anonymous callers, and the rest are rate-limited without it. */
  githubToken: string
}

export interface Input {
  origin: Origin
  label: string
  collect(deps: InputDeps): Promise<Candidate[]>
}

type Raw = Record<string, unknown>

const CDN = 'https://cdn.altstore.io/file/altstore/altstore'
const GITHUB = 'https://api.github.com'
const RAW = 'https://raw.githubusercontent.com'
const EXPLORE = 'https://explore.alt.store/api/v1/directory'
const SIDESTORE = 'https://sidestore.io/default-sources/'
const AWESOME = `${RAW}/victordedomenico/awesome-altstore/main/README.md`

/** GitHub's page size ceiling; one page per topic is plenty for a weekly run. */
const GITHUB_PAGE = 100

/** explore.alt.store is a Mastodon instance; its directory pages at most eighty accounts at a time. */
const EXPLORE_PAGE = 80

/** A directory that never sends an empty page is a directory that would page forever. */
const MAX_EXPLORE_PAGES = 25

const TOPICS = ['altstore-source', 'altstore', 'sidestore', 'altsource'] as const

/** The keys every feed carries and nothing else does — spec §11.1's last row. */
const CODE_QUERY = 'bundleIdentifier localizedDescription downloadURL iconURL extension:json'

/** A root file worth trying when the README named no feed: something called a source, apps, a repo or a feed. */
const FEED_LIKE_NAME = /(source|apps?|repo|altstore|sidestore|feed)/i

const isRecord = (value: unknown): value is Raw => typeof value === 'object' && value !== null && !Array.isArray(value)
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const asString = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined)

async function readText(deps: InputDeps, url: string, headers?: Record<string, string>): Promise<string | null> {
  const outcome = await deps.fetchFeed(url, headers)
  return outcome.status === 'ok' ? new TextDecoder().decode(outcome.bytes) : null
}

async function readJson(deps: InputDeps, url: string, headers?: Record<string, string>): Promise<unknown> {
  const text = await readText(deps, url, headers)
  if (text === null || text.trim() === '') {
    return null
  }
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const githubHeaders = (deps: InputDeps, accept = 'application/vnd.github+json'): Record<string, string> => ({
  accept,
  authorization: `Bearer ${deps.githubToken}`,
  'x-github-api-version': '2022-11-28'
})

const githubSearch = (kind: 'repositories' | 'code', query: string): string =>
  `${GITHUB}/search/${kind}?${new URLSearchParams({ q: query, per_page: String(GITHUB_PAGE) })}`

function candidatesFrom(entries: unknown[], origin: Origin, pick: (entry: Raw) => string | undefined): Candidate[] {
  const found: Candidate[] = []
  for (const entry of entries) {
    if (!isRecord(entry)) {
      continue
    }
    const raw = pick(entry)
    const candidate = raw === undefined ? null : normaliseCandidate(raw, origin)
    if (candidate !== null) {
      found.push(candidate)
    }
  }
  return found
}

/** Every `https://` URL in a body, including one nested inside another's query, as a redirector link carries it. */
function urlsIn(text: string): string[] {
  const found: string[] = []
  let at = text.indexOf('https://')
  while (at !== -1) {
    const end = text.slice(at).search(/[\s"'<>)\]]/)
    found.push(end === -1 ? text.slice(at) : text.slice(at, at + end))
    at = text.indexOf('https://', at + 1)
  }
  return found
}

const looksLikeFeed = (url: string): boolean => {
  try {
    return new URL(url).pathname.endsWith('.json')
  } catch {
    return false
  }
}

const altstoreClassicTrusted: Input = {
  origin: 'altstore-classic-trusted',
  label: 'AltStore Classic trusted list',
  async collect(deps) {
    const json = await readJson(deps, `${CDN}/sources.json`)
    // Classic identifiers are reverse-DNS names, so only an entry that names its URL is a candidate.
    return candidatesFrom(isRecord(json) ? asArray(json.trusted) : [], this.origin, (entry) =>
      asString(entry.sourceURL)
    )
  }
}

const altstorePalTrusted: Input = {
  origin: 'altstore-pal-trusted',
  label: 'AltStore PAL trusted list',
  async collect(deps) {
    const json = await readJson(deps, `${CDN}/marketplace-sources.json`)
    // Entries without `sourceURL` become `https://<identifier>`: `normaliseCandidate` does that for this origin.
    return candidatesFrom(
      isRecord(json) ? asArray(json.trusted) : [],
      this.origin,
      (entry) => asString(entry.sourceURL) ?? asString(entry.identifier)
    )
  }
}

const altstorePalCollections: Input = {
  origin: 'altstore-pal-collections',
  label: 'AltStore PAL recommended collections',
  async collect(deps) {
    const json = await readJson(deps, `${CDN}/recommended-sources.json`)
    const sources = (isRecord(json) ? asArray(json.collections) : []).flatMap((collection) =>
      isRecord(collection) ? asArray(collection.sources) : []
    )
    return candidatesFrom(sources, this.origin, (entry) => asString(entry.url))
  }
}

/** The `href` of the profile field's value, which Mastodon serves as an anchor rather than a bare URL. */
const hrefIn = (html: string): string | undefined => /href="([^"]+)"/.exec(html)?.[1]

const exploreDirectory: Input = {
  origin: 'explore-directory',
  label: 'explore.alt.store directory',
  async collect(deps) {
    const found: Candidate[] = []
    for (let page = 0; page < MAX_EXPLORE_PAGES; page += 1) {
      const query = new URLSearchParams({
        local: 'true',
        limit: String(EXPLORE_PAGE),
        offset: String(page * EXPLORE_PAGE)
      })
      const accounts = await readJson(deps, `${EXPLORE}?${query}`)
      if (!Array.isArray(accounts) || accounts.length === 0) {
        break
      }
      for (const account of accounts) {
        if (!isRecord(account)) {
          continue
        }
        const field = asArray(account.fields).find((entry) => isRecord(entry) && entry.name === 'Source URL')
        const value = isRecord(field) ? asString(field.value) : undefined
        const href = value === undefined ? undefined : hrefIn(value)
        const candidate =
          href === undefined ? null : normaliseCandidate(href, this.origin, asString(account.display_name))
        if (candidate !== null) {
          found.push(candidate)
        }
      }
    }
    return found
  }
}

const sidestoreDefault: Input = {
  origin: 'sidestore-default',
  label: 'SideStore default list',
  async collect(deps) {
    const json = await readJson(deps, SIDESTORE)
    return candidatesFrom(isRecord(json) ? asArray(json.default) : [], this.origin, (entry) =>
      asString(entry.sourceURL)
    )
  }
}

/** `- [host/path](url) — **Name** : description`, the list's own regular line form. */
const AWESOME_LINE = /^- \[[^\]]*\]\((https?:\/\/[^)\s]+)\)(?:\s+—\s+\*\*(.+?)\*\*)?/

const awesomeAltstore: Input = {
  origin: 'awesome-altstore',
  label: 'awesome-altstore',
  async collect(deps) {
    const text = await readText(deps, AWESOME)
    const found: Candidate[] = []
    for (const line of (text ?? '').split('\n')) {
      const match = AWESOME_LINE.exec(line)
      const candidate = match?.[1] === undefined ? null : normaliseCandidate(match[1], this.origin, match[2])
      if (candidate !== null) {
        found.push(candidate)
      }
    }
    return found
  }
}

interface Repository {
  fullName: string
  defaultBranch: string
}

async function repositoriesWithTopic(deps: InputDeps, topic: string): Promise<Repository[]> {
  const json = await readJson(deps, githubSearch('repositories', `topic:${topic}`), githubHeaders(deps))
  const found: Repository[] = []
  for (const item of isRecord(json) ? asArray(json.items) : []) {
    const fullName = isRecord(item) ? asString(item.full_name) : undefined
    if (fullName !== undefined && isRecord(item) && item.fork !== true) {
      found.push({ fullName, defaultBranch: asString(item.default_branch) ?? 'HEAD' })
    }
  }
  return found
}

/** Feed URLs a repository names in its README, or failing that its feed-like JSON files at the root. */
async function feedsOf(deps: InputDeps, repository: Repository): Promise<string[]> {
  const readme = await readText(
    deps,
    `${GITHUB}/repos/${repository.fullName}/readme`,
    githubHeaders(deps, 'application/vnd.github.raw+json')
  )
  const named = [...new Set(urlsIn(readme ?? '').filter(looksLikeFeed))]
  if (named.length > 0) {
    return named
  }
  const contents = await readJson(deps, `${GITHUB}/repos/${repository.fullName}/contents/`, githubHeaders(deps))
  return asArray(contents).flatMap((entry) => {
    const name = isRecord(entry) ? asString(entry.name) : undefined
    return name !== undefined &&
      isRecord(entry) &&
      entry.type === 'file' &&
      name.endsWith('.json') &&
      FEED_LIKE_NAME.test(name)
      ? [`${RAW}/${repository.fullName}/${repository.defaultBranch}/${name}`]
      : []
  })
}

const githubTopic: Input = {
  origin: 'github-topic',
  label: 'GitHub topics',
  async collect(deps) {
    const seen = new Set<string>()
    const found: Candidate[] = []
    for (const topic of TOPICS) {
      for (const repository of await repositoriesWithTopic(deps, topic)) {
        if (seen.has(repository.fullName)) {
          continue
        }
        seen.add(repository.fullName)
        for (const url of await feedsOf(deps, repository)) {
          const candidate = normaliseCandidate(url, this.origin)
          if (candidate !== null) {
            found.push(candidate)
          }
        }
      }
    }
    return found
  }
}

/** Whether a body is a feed with at least one app — spec §11.1's filter for a code-search hit. */
function parsesAsFeedWithApps(text: string | null, url: string): boolean {
  if (text === null) {
    return false
  }
  try {
    return parseFeed(text, { url }).apps.length > 0
  } catch {
    return false
  }
}

const githubCodeSearch: Input = {
  origin: 'github-code-search',
  label: 'GitHub code search',
  async collect(deps) {
    const json = await readJson(deps, githubSearch('code', CODE_QUERY), githubHeaders(deps))
    const found: Candidate[] = []
    for (const item of isRecord(json) ? asArray(json.items) : []) {
      if (!isRecord(item) || !isRecord(item.repository) || item.repository.fork === true) {
        continue
      }
      const fullName = asString(item.repository.full_name)
      const path = asString(item.path)
      if (fullName === undefined || path === undefined) {
        continue
      }
      // `HEAD` rather than a branch name: code search does not say which branch a hit is on, and the raw host
      // resolves `HEAD` to the default one.
      const url = `${RAW}/${fullName}/HEAD/${path}`
      if (!parsesAsFeedWithApps(await readText(deps, url), url)) {
        continue
      }
      const candidate = normaliseCandidate(url, this.origin)
      if (candidate !== null) {
        found.push(candidate)
      }
    }
    return found
  }
}

/** The three lists §11.2 names, in the order they are read. */
const LISTS_WITH_BLOCKS = [`${CDN}/sources.json`, `${CDN}/marketplace-sources.json`, SIDESTORE] as const

/**
 * Every URL the AltStore and SideStore lists say is blocked (spec §11.2).
 *
 * None of the three carries a `blocked` array today; this reads one when it appears, in the shape the trusted
 * arrays already use — `sourceURL`, or a host identifier — and yields nothing otherwise.
 */
export async function blockedUpstream(deps: InputDeps): Promise<string[]> {
  const found: string[] = []
  for (const url of LISTS_WITH_BLOCKS) {
    const json = await readJson(deps, url)
    for (const entry of isRecord(json) ? asArray(json.blocked) : []) {
      const raw = isRecord(entry) ? (asString(entry.sourceURL) ?? asString(entry.identifier)) : undefined
      const spelled = raw === undefined ? null : raw.includes('://') ? raw : `https://${raw}`
      const normalised = spelled === null ? null : normaliseFeedUrl(spelled)
      if (normalised !== null) {
        found.push(normalised)
      }
    }
  }
  return found
}

export const INPUTS: readonly Input[] = [
  altstoreClassicTrusted,
  altstorePalTrusted,
  altstorePalCollections,
  exploreDirectory,
  sidestoreDefault,
  awesomeAltstore,
  githubTopic,
  githubCodeSearch
]
