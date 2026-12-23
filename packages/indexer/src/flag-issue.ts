/**
 * The issue that carries the flag suggestions, "Flags to review", kept as `health-issue.ts` keeps its own: a fixed
 * title, the body written whole every time, and closed when the list is empty.
 *
 * It is an issue apart from the health one, which closes as soon as nothing is failing. The evidence quotes what a
 * publisher wrote, so it is escaped before it lands in a document a maintainer trusts.
 */
import type { FlagSuggestion } from './flag-suggestions.ts'
import type { AppClient } from './github-app.ts'
import { escapeMarkdown } from './pull-request-body.ts'

/** How the issue is found again. */
export const FLAG_ISSUE_TITLE = 'Flags to review'

const FLAG_LABEL = 'flags'

export function flagIssueBody(suggestions: readonly FlagSuggestion[], now: Date): string {
  return [
    `${suggestions.length} flag${suggestions.length === 1 ? '' : 's'} to review, as of ${now.toISOString().slice(0, 10)}.`,
    '',
    'Written again by `health.yml` every day. Nothing here has been applied: a reviewer looks at the source and, if the',
    'evidence holds, adds the flag to its registry entry in a pull request (`docs/patterns/registry.md`). The issue closes',
    'when the list is empty.',
    '',
    '| Source | Flag | Evidence |',
    '| --- | --- | --- |',
    ...suggestions.map(
      (suggestion) => `| \`${suggestion.slug}\` | \`${suggestion.flag}\` | ${escapeMarkdown(suggestion.evidence)} |`
    ),
    ''
  ].join('\n')
}

export async function syncFlagIssue(
  client: AppClient,
  suggestions: readonly FlagSuggestion[],
  now: Date
): Promise<void> {
  if (suggestions.length === 0) {
    const existing = await client.findOpenIssue(FLAG_ISSUE_TITLE)
    if (existing !== null) {
      await client.closeIssue(existing.number)
    }
    return
  }

  await client.upsertIssue({ title: FLAG_ISSUE_TITLE, body: flagIssueBody(suggestions, now), labels: [FLAG_LABEL] })
}
