/**
 * The one issue spec §11.3 keeps: "Sources failing for 7 days", updated in place, closed on recovery.
 *
 * One issue rather than one per source, because the failure mode is a maintainer ignoring twenty notifications
 * about twenty dead hosts. The title is fixed so the next run can find it, the body is regenerated whole so a
 * recovered source simply stops appearing, and an empty report closes it — a health issue that stays open with
 * nothing in it is one nobody reads.
 *
 * Every error message came from a stranger's server and is escaped before it lands in a document a maintainer
 * trusts, the same rule the pull request bodies follow.
 */
import type { AppClient } from './github-app.ts'
import type { HealthRow } from './health.ts'
import { escapeMarkdown } from './pull-request-body.ts'

/** Exactly §11.3's words, because it is how the issue is found again. */
export const HEALTH_ISSUE_TITLE = 'Sources failing for 7 days'

/** The label the issue carries, so a maintainer can filter it and a workflow can find it. */
const HEALTH_LABEL = 'health'

const SUGGESTION: Record<HealthRow['action'], string> = {
  wait: 'wait — a bad week for someone’s server',
  block: 'block — the name or the path is gone',
  remove: 'remove — gone for a month'
}

const isoDate = (date: Date | null): string => (date === null ? 'never' : date.toISOString().slice(0, 10))

export function healthIssueBody(rows: readonly HealthRow[], now: Date): string {
  const table = [
    '| Source | Last error | Last succeeded | Suggested |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (row) =>
        `| \`${row.slug}\` | ${escapeMarkdown(row.error ?? 'unknown error')} | ${isoDate(row.lastChangedAt)} | ${SUGGESTION[row.action]} |`
    )
  ]
  return [
    `${rows.length} source${rows.length === 1 ? '' : 's'} failing for a week or more, as of ${isoDate(now)}.`,
    '',
    'Updated in place by `health.yml` every day; a source that recovers drops off the list, and the issue closes when',
    'the list is empty. Blocking and removing are a reviewer’s decisions, made in the registry (`docs/patterns/registry.md`).',
    '',
    ...table,
    ''
  ].join('\n')
}

export async function syncHealthIssue(client: AppClient, rows: readonly HealthRow[], now: Date): Promise<void> {
  const existing = await client.findOpenIssue(HEALTH_ISSUE_TITLE)

  if (rows.length === 0) {
    if (existing !== null) {
      await client.closeIssue(existing.number)
    }
    return
  }

  await client.upsertIssue({ title: HEALTH_ISSUE_TITLE, body: healthIssueBody(rows, now), labels: [HEALTH_LABEL] })
}
