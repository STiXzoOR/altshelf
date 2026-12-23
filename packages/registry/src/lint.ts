/**
 * What the schema cannot check, and the summary the registry workflow posts on a pull request.
 *
 * The schema validates a file on its own. Everything here is a fact about the folder as a whole — that no two
 * entries claim the same slug, URL or identity, and that entries rendering as one source agree about what they are.
 * Those only exist once every file has been read together.
 *
 * Severity is the other half. A malformed entry is a defect in the file under review and fails the pull request; a
 * feed that did not answer is not. Spec §2 measured about a quarter of feeds offline at any moment, so failing on
 * that would make the gate flaky by construction and would say nothing about the change being reviewed. A source
 * that stays dead is the health issue's business (§11.3), not the lint's.
 *
 * Fetching is injected rather than imported. Spec §5.2 gives this a `--fetch` mode, and `@altshelf/indexer` owns the
 * one fetcher in the repository; importing it here would also be a cycle, since the indexer reads the registry. The
 * command line composes the two. Without a fetcher this touches no network at all, which is what lets it run in a
 * pre-commit hook.
 */
import { normalizeSourceId } from '@altshelf/core/source-id'
import type { RegistryEntry } from './schema.ts'

export type LintRule =
  | 'duplicate-slug'
  | 'duplicate-url'
  | 'duplicate-id'
  | 'group-disagreement'
  | 'unsorted-overrides'
  | 'unfetchable'

export type LintSeverity = 'error' | 'warning'

export interface LintProblem {
  rule: LintRule
  severity: LintSeverity
  /** The slugs involved. A duplicate concerns two entries and naming one of them is half a report. */
  slugs: string[]
  message: string
}

export interface FeedCheck {
  ok: boolean
  message?: string
}

export interface LintOptions {
  /** Supplied by the runner, which wires in the indexer's fetcher. Absent means no network. */
  fetchFeed?: (url: string) => Promise<FeedCheck>
  /** Slugs to fetch. Absent fetches every entry; a pull request passes the ones it touched. */
  only?: readonly string[]
  /** The bundle ids of each override file, in the order the file lists them. */
  overrides?: Readonly<Record<string, readonly string[]>>
}

export interface LintReport {
  /** False only when something must be fixed. A warning does not block a merge. */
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
      severity: 'error' as const,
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
        severity: 'error',
        slugs: pair[1].map((entry) => entry.slug),
        message: `group "${pair[0]}" renders as one source but its entries disagree about trust or flags`
      })
    }
  }
  return problems
}

/**
 * An override file is one object many pull requests add a line to. In code-point order, two of them adding different
 * apps rarely touch the same line, and a reviewer sees at once whether an app is already there.
 */
function unsortedOverrides(overrides: Readonly<Record<string, readonly string[]>>): LintProblem[] {
  return Object.entries(overrides).flatMap(([file, bundleIds]) => {
    const misplaced = bundleIds.find((bundleId, index) => index > 0 && bundleId < (bundleIds[index - 1] ?? ''))
    if (misplaced === undefined) {
      return []
    }
    return [
      {
        rule: 'unsorted-overrides' as const,
        severity: 'error' as const,
        slugs: [],
        message: `${file} is not sorted by bundle id: "${misplaced}" belongs further up`
      }
    ]
  })
}

function writeSummary(checked: number, problems: readonly LintProblem[]): string {
  const sources = `${checked} source${checked === 1 ? '' : 's'}`
  const errors = problems.filter((problem) => problem.severity === 'error')
  const warnings = problems.filter((problem) => problem.severity === 'warning')

  if (problems.length === 0) {
    return `Checked ${sources}: no problems.`
  }

  const sections: string[] = []
  if (errors.length > 0) {
    const count = `${errors.length} problem${errors.length === 1 ? '' : 's'}`
    sections.push(
      `Checked ${sources} and found ${count} that must be fixed.\n\n` +
        errors.map((problem) => `- **${problem.rule}** — ${problem.message}`).join('\n')
    )
  } else {
    sections.push(`Checked ${sources}: nothing to fix.`)
  }

  if (warnings.length > 0) {
    sections.push(
      `${warnings.length} source${warnings.length === 1 ? '' : 's'} did not respond. This does not block the ` +
        `merge — about a quarter of feeds are offline at any moment, and a source that stays down is tracked by ` +
        `the health issue.\n\n` +
        warnings.map((problem) => `- ${problem.message}`).join('\n')
    )
  }

  return sections.join('\n\n')
}

export async function lintRegistry(entries: readonly RegistryEntry[], options: LintOptions): Promise<LintReport> {
  const problems: LintProblem[] = [
    ...duplicates(entries, 'duplicate-slug', 'slug', (entry) => entry.slug),
    ...duplicates(entries, 'duplicate-url', 'url', (entry) => entry.url),
    ...duplicates(entries, 'duplicate-id', 'source id', (entry) => normalizeSourceId(entry.url)),
    ...groupDisagreements(entries),
    ...unsortedOverrides(options.overrides ?? {})
  ]

  let fetched = 0
  if (options.fetchFeed !== undefined) {
    const fetchFeed = options.fetchFeed
    for (const entry of entries) {
      // Blocked sources are not fetched. They are deliberately not on the site, and asking a source that requested
      // removal for its feed on every pull request is the wrong thing to do.
      if (entry.blocked || (options.only !== undefined && !options.only.includes(entry.slug))) {
        continue
      }
      fetched += 1
      const check = await fetchFeed(entry.url)
      if (!check.ok) {
        problems.push({
          rule: 'unfetchable',
          severity: 'warning',
          slugs: [entry.slug],
          message: `${entry.slug} did not respond with a feed: ${check.message ?? 'unknown reason'}`
        })
      }
    }
  }

  return {
    ok: problems.every((problem) => problem.severity !== 'error'),
    checked: entries.length,
    fetched,
    problems,
    summary: writeSummary(entries.length, problems)
  }
}
