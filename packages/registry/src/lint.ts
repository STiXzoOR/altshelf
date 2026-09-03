/**
 * What the schema cannot check, and the summary the registry workflow posts on a pull request.
 *
 * The schema validates a file on its own. Everything here is a fact about the folder as a whole — that no two
 * entries claim the same slug, URL or identity, and that entries rendering as one source agree about what they are.
 * Those only exist once every file has been read together.
 *
 * Fetching is injected rather than imported. Spec §5.2 gives this a `--fetch` mode, and `@altshelf/indexer` owns the
 * one fetcher in the repository; importing it here would also be a cycle, since the indexer reads the registry. The
 * command line composes the two. Without a fetcher this touches no network at all, which is what lets it run in a
 * pre-commit hook.
 */
import { normalizeSourceId } from '@altshelf/core/source-id'
import type { RegistryEntry } from './schema.ts'

export type LintRule = 'duplicate-slug' | 'duplicate-url' | 'duplicate-id' | 'group-disagreement' | 'unfetchable'

export interface LintProblem {
  rule: LintRule
  /** The slugs involved. A duplicate concerns two entries and naming one of them is half a report. */
  slugs: string[]
  message: string
}

export interface FeedCheck {
  ok: boolean
  message?: string
}

export interface LintOptions {
  /** Supplied by the CLI, which wires in the indexer's fetcher. Absent means no network. */
  fetchFeed?: (url: string) => Promise<FeedCheck>
}

export interface LintReport {
  ok: boolean
  checked: number
  fetched: number
  problems: LintProblem[]
  /** Markdown. The registry workflow posts this as a pull request comment, so it is written for a person. */
  summary: string
}

/** Collects entries by some key and reports every key claimed more than once. */
function duplicates(
  entries: readonly RegistryEntry[],
  rule: LintRule,
  label: string,
  keyOf: (entry: RegistryEntry) => string
): LintProblem[] {
  const seen = new Map<string, RegistryEntry[]>()
  for (const entry of entries) {
    const key = keyOf(entry)
    seen.set(key, [...(seen.get(key) ?? []), entry])
  }

  return [...seen]
    .filter((pair) => pair[1].length > 1)
    .map((pair) => ({
      rule,
      slugs: pair[1].map((entry) => entry.slug),
      message: `${label} "${pair[0]}" is claimed by ${pair[1].map((entry) => entry.slug).join(', ')}`
    }))
}

/**
 * Entries sharing a group render as one source with several feeds (spec §5.1), so a disagreement about trust or
 * flags between them is a disagreement about what a single storefront shows — and the interface has one badge.
 */
function groupDisagreements(entries: readonly RegistryEntry[]): LintProblem[] {
  const groups = new Map<string, RegistryEntry[]>()
  for (const entry of entries) {
    if (entry.group !== undefined) {
      groups.set(entry.group, [...(groups.get(entry.group) ?? []), entry])
    }
  }

  const problems: LintProblem[] = []
  for (const pair of groups) {
    const trusts = new Set(pair[1].map((entry) => entry.trust))
    const flags = new Set(pair[1].map((entry) => [...entry.flags].toSorted().join(',')))
    if (trusts.size > 1 || flags.size > 1) {
      problems.push({
        rule: 'group-disagreement',
        slugs: pair[1].map((entry) => entry.slug),
        message: `group "${pair[0]}" renders as one source but its entries disagree about trust or flags`
      })
    }
  }
  return problems
}

function writeSummary(checked: number, problems: readonly LintProblem[]): string {
  const sources = `${checked} source${checked === 1 ? '' : 's'}`
  if (problems.length === 0) {
    return `Checked ${sources}: no problems.`
  }

  const count = `${problems.length} problem${problems.length === 1 ? '' : 's'}`
  const lines = problems.map((problem) => `- **${problem.rule}** — ${problem.message}`)
  return `Checked ${sources} and found ${count}.\n\n${lines.join('\n')}`
}

export async function lintRegistry(entries: readonly RegistryEntry[], options: LintOptions): Promise<LintReport> {
  const problems: LintProblem[] = [
    ...duplicates(entries, 'duplicate-slug', 'slug', (entry) => entry.slug),
    ...duplicates(entries, 'duplicate-url', 'url', (entry) => entry.url),
    ...duplicates(entries, 'duplicate-id', 'source id', (entry) => normalizeSourceId(entry.url)),
    ...groupDisagreements(entries)
  ]

  let fetched = 0
  if (options.fetchFeed !== undefined) {
    const fetchFeed = options.fetchFeed
    for (const entry of entries) {
      // Blocked sources are not fetched. They are deliberately not on the site, and asking a source that requested
      // removal for its feed on every pull request is the wrong thing to do.
      if (entry.blocked) {
        continue
      }
      fetched += 1
      const check = await fetchFeed(entry.url)
      if (!check.ok) {
        problems.push({
          rule: 'unfetchable',
          slugs: [entry.slug],
          message: `${entry.slug} did not fetch and parse: ${check.message ?? 'unknown reason'}`
        })
      }
    }
  }

  return {
    ok: problems.length === 0,
    checked: entries.length,
    fetched,
    problems,
    summary: writeSummary(entries.length, problems)
  }
}
