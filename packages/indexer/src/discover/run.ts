/**
 * One discovery run: every input, one pull request (spec §11.1, §11.2).
 *
 * The run proposes and never writes. It builds registry entries and hands them to the App as a pull request that a
 * human merges (ADR 0001, and the plan's Decision 2 for blocked lists), which is also why a dry run is a first-class
 * mode: a crawler that cannot be run without writing is a crawler nobody runs.
 *
 * Candidates are dropped before any fetch when the registry, the declined list or an open pull request already
 * knows them — the same order the submit flow keeps, for the same reason: a stranger's server should not pay for
 * what we could have answered ourselves. Survivors are fetched through the indexer's fetcher and parsed; the ones
 * that fail are listed rather than proposed. The same pass recomputes origins for entries already carried (ADR
 * 0029) and proposes `blocked: true` for anything an upstream list now blocks, and one pull request carries all
 * three, amended on the next run rather than duplicated (Decision 3).
 */
import { sourceKind } from '@altshelf/core/kinds'
import { parseFeed } from '@altshelf/core/parse'
import { normalizeSourceId } from '@altshelf/core/source-id'
import type { Declined } from '@altshelf/registry/declined-schema'
import { entryJson } from '@altshelf/registry/entry-json'
import { type Origin, type RegistryEntry, registryEntrySchema } from '@altshelf/registry/schema'
import { normaliseFeedUrl } from '../feed-url.ts'
import type { FetchOutcome } from '../fetcher.ts'
import type { AppClient } from '../github-app.ts'
import { discoveryBody, type DiscoveryProposal, idsFromBody } from '../pull-request-body.ts'
import { freeSlug } from '../slug.ts'
import { type Candidate, mergeCandidates } from './candidate.ts'
import type { Input } from './inputs.ts'

export interface DiscoveryDeps {
  inputs: readonly Input[]
  registry: readonly RegistryEntry[]
  declined: readonly Declined[]
  github: AppClient
  fetchFeed: (url: string, headers?: Record<string, string>) => Promise<FetchOutcome>
  /** Every URL the upstream lists say is blocked. */
  blockedUpstream(): Promise<readonly string[]>
  now(): Date
  /** Report only; open nothing. */
  dryRun?: boolean
  log?(line: string): void
}

export interface DiscoveryReport {
  proposed: readonly DiscoveryProposal[]
  unreachable: readonly { url: string; reason: string }[]
  originUpdates: readonly { slug: string; origins: readonly Origin[] }[]
  blocked: readonly { slug: string; reason: string }[]
  pullRequest: { number: number; url: string } | null
}

/** Where a registry entry lives, from the repository root. Spec §5.1. */
const SOURCES_PATH = 'packages/registry/registry/sources'

/** The reason §11.2 fixes. */
const BLOCKED_UPSTREAM = 'blocked upstream'

const isoDate = (date: Date): string => date.toISOString().slice(0, 10)

const entryPath = (slug: string): string => `${SOURCES_PATH}/${slug}.json`

/** Every input, each on its own; one that throws is logged and costs the run nothing else. */
async function collectAll(deps: DiscoveryDeps): Promise<readonly Candidate[]> {
  const found: Candidate[] = []
  for (const input of deps.inputs) {
    try {
      const candidates = await input.collect({
        fetchFeed: deps.fetchFeed,
        githubToken: await deps.github.installationToken()
      })
      deps.log?.(`${input.label}: ${candidates.length} candidate${candidates.length === 1 ? '' : 's'}`)
      found.push(...candidates)
    } catch (error) {
      deps.log?.(`${input.label}: skipped — ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return mergeCandidates(found)
}

async function pendingIds(github: AppClient): Promise<Set<string>> {
  const pending = new Set<string>()
  for (const pull of await github.findOpenPullRequests('source')) {
    for (const id of idsFromBody(pull.body)) {
      pending.add(id)
    }
  }
  return pending
}

interface Fetched {
  proposal: DiscoveryProposal
}

interface Unreachable {
  url: string
  reason: string
}

async function fetchCandidate(
  deps: DiscoveryDeps,
  candidate: Candidate,
  id: string,
  taken: Set<string>
): Promise<Fetched | Unreachable> {
  const outcome = await deps.fetchFeed(candidate.url)
  if (outcome.status !== 'ok') {
    return {
      url: candidate.url,
      reason: outcome.status === 'unchanged' ? 'answered 304 to a first request' : outcome.message
    }
  }
  try {
    const feed = parseFeed(outcome.bytes, { url: outcome.url })
    const slug = freeSlug(feed.source.name, candidate.url, taken)
    taken.add(slug)
    return {
      proposal: {
        slug,
        name: feed.source.name,
        url: candidate.url,
        id,
        kind: sourceKind(feed.apps),
        appCount: feed.apps.length,
        origins: candidate.origins
      }
    }
  } catch (error) {
    return { url: candidate.url, reason: `not a feed: ${error instanceof Error ? error.message : String(error)}` }
  }
}

const isFetched = (result: Fetched | Unreachable): result is Fetched => 'proposal' in result
const isUnreachable = (result: Fetched | Unreachable): result is Unreachable => !('proposal' in result)

export async function runDiscovery(deps: DiscoveryDeps): Promise<DiscoveryReport> {
  const today = isoDate(deps.now())
  const byId = new Map(deps.registry.map((entry) => [normalizeSourceId(entry.url), entry]))
  const declined = new Set(deps.declined.map((entry) => entry.id))
  const pending = await pendingIds(deps.github)
  const taken = new Set(deps.registry.map((entry) => entry.slug))

  const files = new Map<string, string>()
  const originUpdates: { slug: string; origins: readonly Origin[] }[] = []
  const fresh: { candidate: Candidate; id: string }[] = []
  const seenIds = new Set<string>()

  for (const candidate of await collectAll(deps)) {
    const id = normalizeSourceId(candidate.url)
    if (seenIds.has(id)) {
      continue
    }
    seenIds.add(id)

    const carried = byId.get(id)
    if (carried !== undefined) {
      // ADR 0029: a source we already carry that turns up somewhere new gains that origin. Existing order first,
      // so a diff reads as an addition rather than a reshuffle.
      const gained = candidate.origins.filter((origin) => !carried.origins.includes(origin)).toSorted()
      if (gained.length > 0) {
        const origins = [...carried.origins, ...gained]
        originUpdates.push({ slug: carried.slug, origins })
        files.set(entryPath(carried.slug), entryJson({ ...carried, origins }))
      }
      continue
    }
    if (declined.has(id) || pending.has(id)) {
      continue
    }
    fresh.push({ candidate, id })
  }

  const results = []
  for (const item of fresh) {
    results.push(await fetchCandidate(deps, item.candidate, item.id, taken))
  }
  const proposed = results.filter(isFetched).map((result) => result.proposal)
  const unreachable = results.filter(isUnreachable)

  for (const proposal of proposed) {
    const entry: RegistryEntry = registryEntrySchema.parse({
      $schema: '../../schema/source.schema.json',
      slug: proposal.slug,
      url: proposal.url,
      trust: 'unverified',
      flags: [],
      origins: proposal.origins,
      added: today,
      addedBy: 'crawler',
      blocked: false
    })
    files.set(entryPath(proposal.slug), entryJson(entry))
  }

  const blocked: { slug: string; reason: string }[] = []
  for (const url of await deps.blockedUpstream()) {
    const normalised = normaliseFeedUrl(url)
    const carried = normalised === null ? undefined : byId.get(normalizeSourceId(normalised))
    if (carried === undefined || carried.blocked) {
      continue
    }
    blocked.push({ slug: carried.slug, reason: BLOCKED_UPSTREAM })
    files.set(
      entryPath(carried.slug),
      entryJson({ ...carried, blocked: true, blockedReason: BLOCKED_UPSTREAM, blockedAt: today })
    )
  }

  const report = { proposed, unreachable, originUpdates, blocked }
  if (files.size === 0 || deps.dryRun === true) {
    deps.log?.(files.size === 0 ? 'nothing new' : 'dry run: no pull request opened')
    return { ...report, pullRequest: null }
  }

  // One open discovery pull request at a time: the next run amends it on its own branch rather than opening a
  // second, or a weekly run leaves fifty-two open a year (Decision 3).
  const existing = (await deps.github.findOpenPullRequests('discovery'))[0]
  const opened = await deps.github.openPullRequest({
    branch: existing?.branch ?? `discovery/${today}`,
    title: `feat(registry): discovery run of ${today}`,
    body: discoveryBody({ date: today, ...report }),
    labels: ['source', 'discovery'],
    files,
    amend: existing !== undefined
  })
  deps.log?.(`pull request #${opened.number}: ${opened.url}`)

  return { ...report, pullRequest: { number: opened.number, url: opened.url } }
}
