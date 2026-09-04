/**
 * A submission, from a stranger's form to a pull request, in the order spec §10 fixes.
 *
 * The order is the security property. Rate limit and bot check first, so an abusive client costs one function
 * invocation; the shared schema next, so nothing malformed goes further; then every duplicate check — registry,
 * declined list, open pull requests — before a single socket opens, so resubmitting something already refused
 * costs a stranger's server nothing (the plan's Decision 4). Only then the fetch, through the indexer's fetcher and
 * its refusals, the parse, the entry and the pull request.
 *
 * Everything with a side effect arrives as a dependency: the action wires the real ones, a test wires spies and an
 * MSW-served feed. The exported server action takes one argument for the same reason — a second parameter on a
 * server action is client-controlled, and these must never be.
 */
import { sourceKind } from '@altshelf/core/kinds'
import { parseFeed } from '@altshelf/core/parse'
import { normalizeSourceId, slugify } from '@altshelf/core/source-id'
import { normaliseFeedUrl } from '@altshelf/indexer/feed-url'
import type { FetchOutcome } from '@altshelf/indexer/fetcher'
import { type AppClient, GitHubError } from '@altshelf/indexer/github-app'
import { idsFromBody, submissionBody } from '@altshelf/indexer/pull-request-body'
import type { Declined } from '@altshelf/registry/declined'
import { entryJson } from '@altshelf/registry/entry-json'
import { type RegistryEntry, registryEntrySchema } from '@altshelf/registry/schema'
import type { RegistryIndexEntry } from '@/data/db/registry'
import type { SubmitResult } from './result.ts'
import { submitSchema } from './schema.ts'

export type { RegistryIndexEntry }

export interface SubmissionDeps {
  /** `true` when this client has used up its allowance. */
  rateLimit(): Promise<boolean>
  /** `true` when the request came from something that is not a browser a person is using. */
  botCheck(): Promise<boolean>
  registry(): Promise<readonly RegistryIndexEntry[]>
  declined: readonly Declined[]
  github: AppClient
  fetchFeed(url: string): Promise<FetchOutcome>
  now(): Date
}

/** Where a registry entry lives, from the repository root. Spec §5.1. */
const SOURCES_PATH = 'packages/registry/registry/sources'

/** The label the open-pull-request check reads. Spec §10 step 2. */
const SOURCE_LABEL = 'source'

/**
 * A slug nobody holds yet: the feed's name, or the host when the name has nothing sluggable, with a numeric suffix
 * on collision. `-2` rather than `-1`, because the second Delta is the second one.
 */
function freeSlug(name: string, url: string, taken: ReadonlySet<string>): string {
  const base = slugify(name) || slugify(new URL(url).hostname)
  if (!taken.has(base)) {
    return base
  }
  for (let suffix = 2; ; suffix += 1) {
    const candidate = `${base}-${suffix}`
    if (!taken.has(candidate)) {
      return candidate
    }
  }
}

const isoDate = (date: Date): string => date.toISOString().slice(0, 10)

export async function runSubmission(input: unknown, deps: SubmissionDeps): Promise<SubmitResult> {
  if (await deps.rateLimit()) {
    return { ok: false, reason: 'rate-limited' }
  }
  if (await deps.botCheck()) {
    return { ok: false, reason: 'bot' }
  }

  const parsed = submitSchema.safeParse(input)
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors
    const errors = Object.fromEntries(Object.entries(flat).map(([field, messages]) => [field, messages ?? []]))
    return { ok: false, reason: 'invalid', errors }
  }
  const submission = parsed.data

  const url = normaliseFeedUrl(submission.url)
  if (url === null) {
    return { ok: false, reason: 'invalid', errors: { url: ['must be an HTTPS address'] } }
  }
  const id = normalizeSourceId(url)

  const registry = await deps.registry()
  const carried = registry.find((entry) => entry.id === id)
  if (carried !== undefined) {
    // A blocked source is carried too, but its page is gone; pointing a visitor at it would be a 404 dressed as an
    // answer. It was reviewed and refused, which is what "declined" says.
    return carried.blocked ? { ok: false, reason: 'declined' } : { ok: false, reason: 'duplicate', slug: carried.slug }
  }
  if (deps.declined.some((entry) => entry.id === id)) {
    return { ok: false, reason: 'declined' }
  }
  const pending = await deps.github.findOpenPullRequests(SOURCE_LABEL)
  if (pending.some((pullRequest) => idsFromBody(pullRequest.body).includes(id))) {
    return { ok: false, reason: 'pending' }
  }

  const outcome = await deps.fetchFeed(url)
  if (outcome.status !== 'ok') {
    return { ok: false, reason: 'unreachable' }
  }

  let feed
  try {
    feed = parseFeed(outcome.bytes, { url: outcome.url })
  } catch {
    return { ok: false, reason: 'unparseable' }
  }

  const slug = freeSlug(feed.source.name, url, new Set(registry.map((entry) => entry.slug)))
  const entry: RegistryEntry = registryEntrySchema.parse({
    $schema: '../../schema/source.schema.json',
    slug,
    url,
    trust: 'unverified',
    flags: [],
    origins: ['submission'],
    added: isoDate(deps.now()),
    addedBy: submission.handle ?? 'anonymous',
    blocked: false
  })

  const body = submissionBody({
    name: feed.source.name,
    url,
    id,
    kind: sourceKind(feed.apps),
    apps: feed.apps.map((app) => ({ name: app.name, bundleId: app.bundleIdentifier })),
    warnings: feed.warnings.map((warning) =>
      warning.detail === undefined ? warning.code : `${warning.code}: ${warning.detail}`
    ),
    feedNsfw: feedDeclaresNsfw(outcome.bytes),
    relationship: submission.relationship,
    handle: submission.handle,
    notes: submission.notes
  })

  try {
    const opened = await deps.github.openPullRequest({
      branch: `source/${slug}`,
      title: `feat(registry): add ${slug}`,
      body,
      labels: [SOURCE_LABEL, 'submission'],
      files: new Map([[`${SOURCES_PATH}/${slug}.json`, entryJson(entry)]]),
      amend: false
    })
    return { ok: true, url: opened.url }
  } catch (error) {
    if (error instanceof GitHubError) {
      return { ok: false, reason: 'failed' }
    }
    throw error
  }
}

/**
 * Whether the feed's own top-level `nsfw` is `true`.
 *
 * Read from the raw body rather than the parsed source, because the parser drops keys the format does not define,
 * and this one is exactly such a key: it is a hint for the reviewer (spec §5.1) and never a field of ours.
 */
function feedDeclaresNsfw(bytes: Uint8Array): boolean {
  try {
    const raw: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return typeof raw === 'object' && raw !== null && 'nsfw' in raw && raw.nsfw === true
  } catch {
    return false
  }
}
