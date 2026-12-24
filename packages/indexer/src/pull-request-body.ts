/**
 * The bodies of the pull requests the App opens: one for a submission, one for a discovery run.
 *
 * A pull request body is a document a maintainer is about to trust, and a submission carries text a stranger typed.
 * Everything from a feed or a form — a name, a note, an app title — is Markdown-escaped before it is written, and
 * the submitter's notes are quoted as well, so nothing a visitor writes can become a heading, a link or a ticked box
 * in the reviewer's own checklist (`docs/patterns/forms.md`, spec §12).
 *
 * The body is also machine-read. Spec §10 refuses a submission that an open pull request already proposes, found
 * "by `id:` in the body", so every body carries one line of the exact form `- id: <normalised id>` per source it
 * proposes, and `idsFromBody` is the one reader of that line. Nothing else in the body has a fixed shape.
 */
import type { sourceKind } from '@altshelf/core/kinds'

export type FeedKind = ReturnType<typeof sourceKind>

export interface SubmissionApp {
  name: string
  bundleId: string
}

export type Relationship = 'developer' | 'community' | 'found'

export interface SubmissionBodyInput {
  /** What the feed calls itself. A stranger's text. */
  name: string
  /** Normalised, HTTPS. */
  url: string
  /** The normalised source id — host, port and path — that the registry and the database key on. */
  id: string
  kind: FeedKind
  /** Every app the feed carries; the body tables the first ten and counts the rest. */
  apps: readonly SubmissionApp[]
  /** Parser warnings, already worded. */
  warnings: readonly string[]
  /** The feed's own `nsfw` claim. Recorded as a hint, never copied into the entry (`docs/patterns/registry.md`). */
  feedNsfw: boolean
  relationship: Relationship
  handle?: string | undefined
  notes?: string | undefined
}

export interface DiscoveryProposal {
  slug: string
  name: string
  url: string
  id: string
  kind: FeedKind
  appCount: number
  origins: readonly string[]
}

export interface DiscoveryBodyInput {
  /** The day of the run, ISO date. */
  date: string
  proposed: readonly DiscoveryProposal[]
  unreachable: readonly { url: string; reason: string }[]
  originUpdates: readonly { slug: string; origins: readonly string[] }[]
  blocked: readonly { slug: string; reason: string }[]
}

/** How many apps a submission body tables before it counts the rest. Spec §10 point 6. */
const TABLED_APPS = 10

/**
 * Backslash-escapes every ASCII punctuation character CommonMark gives a meaning to.
 *
 * The whole set rather than the few that "matter", because which ones matter depends on where the text lands: `|`
 * only inside a table, `-` only at the start of a line, `#` only after a newline. Escaping all of them costs nothing
 * — GitHub drops the backslashes when it renders — and means the caller never has to know where the text is going.
 */
export function escapeMarkdown(text: string): string {
  return text.replaceAll(/[\\`*_{}[\]()#+\-.!|<>~]/g, (character) => `\\${character}`)
}

/**
 * Turns text into a quote block, one `> ` per line including blank ones.
 *
 * A blank line without the marker ends the block, and everything after it would be parsed as the document's own
 * Markdown again — which is exactly the escape a two-paragraph note would otherwise get.
 */
export function quote(text: string): string {
  return text
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n')
}

const ID_LINE = /^- id: (\S+)$/gm

/** Every `- id:` line in a body, in order. The reader of the shape the two templates write. */
export function idsFromBody(body: string): string[] {
  return [...body.matchAll(ID_LINE)].map((match) => match[1] ?? '').filter((id) => id !== '')
}

const RELATIONSHIP_WORDING: Record<Relationship, string> = {
  developer: 'the developer of these apps',
  community: 'a member of the community who knows the publisher',
  found: 'someone who found it and thought it belonged here'
}

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`

function appsTable(apps: readonly SubmissionApp[]): string {
  const rows = apps.slice(0, TABLED_APPS).map((app) => `| ${escapeMarkdown(app.name)} | \`${app.bundleId}\` |`)
  const table = ['| Name | Bundle identifier |', '| --- | --- |', ...rows].join('\n')
  const rest = apps.length - TABLED_APPS
  return rest > 0 ? `${table}\n\n…and ${rest} more.` : table
}

function warningsList(warnings: readonly string[]): string {
  return warnings.length === 0
    ? 'None. The feed parsed without repair.'
    : warnings.map((warning) => `- ${escapeMarkdown(warning)}`).join('\n')
}

const REVIEWER_CHECKLIST = [
  '- [ ] trust level — who actually publishes this, not who the feed says does',
  '- [ ] flags — `nsfw`, `tweaked`, `jailbreak`; under-flagging is the failure that matters',
  '- [ ] policy — nothing here that the takedown or content policy refuses',
  '- [ ] slug — short, permanent, and not a name another source would want'
].join('\n')

export function submissionBody(input: SubmissionBodyInput): string {
  const nsfw = input.feedNsfw
    ? 'the feed declares itself sensitive (`nsfw: true`). A hint for the reviewer, not a decision.'
    : 'the feed does not declare itself sensitive.'

  const submitter = [
    `- relationship: ${RELATIONSHIP_WORDING[input.relationship]}`,
    `- handle: ${input.handle === undefined ? 'anonymous' : `@${escapeMarkdown(input.handle)}`}`
  ]
  const notes =
    input.notes === undefined || input.notes.trim() === ''
      ? 'No notes.'
      : `Notes, quoted verbatim:\n\n${quote(escapeMarkdown(input.notes))}`

  return [
    '## Source',
    '',
    `- name: ${escapeMarkdown(input.name)}`,
    `- url: ${input.url}`,
    `- id: ${input.id}`,
    `- kind: ${input.kind}`,
    `- apps: ${plural(input.apps.length, 'app')}`,
    `- nsfw: ${nsfw}`,
    '',
    '## Apps',
    '',
    appsTable(input.apps),
    '',
    '## Warnings',
    '',
    warningsList(input.warnings),
    '',
    '## Submitter',
    '',
    ...submitter,
    '',
    notes,
    '',
    '## Reviewer checklist',
    '',
    REVIEWER_CHECKLIST,
    ''
  ].join('\n')
}

/**
 * A URL as a Markdown link target inside a table cell.
 *
 * `new URL()` leaves `|` and `)` alone, and each one ends something here: the pipe ends the cell and the parenthesis
 * ends the link. Percent-encoding the two is the whole difference between a link and a broken row.
 */
const linkTarget = (url: string): string => url.replaceAll('|', '%7C').replaceAll(')', '%29')

function proposedSection(proposed: readonly DiscoveryProposal[]): string[] {
  if (proposed.length === 0) {
    return ['Nothing new. Every candidate the directories listed is already in the registry, declined, or pending.']
  }
  const rows = proposed.map(
    (source) =>
      `| [${escapeMarkdown(source.name)}](${linkTarget(source.url)}) \`${source.slug}\` | ${source.appCount} | ${source.kind} |`
  )
  const ids = proposed.map((source) => `- id: ${source.id}`)
  return [
    '| Source | Apps | Kind |',
    '| --- | --- | --- |',
    ...rows,
    '',
    'Ids, for the duplicate check the next run and the submit form make:',
    '',
    ...ids
  ]
}

function listOrNone(items: readonly string[], none: string): string[] {
  return items.length === 0 ? [none] : [...items]
}

export function discoveryBody(input: DiscoveryBodyInput): string {
  return [
    `Discovery run of ${input.date}. Every entry below arrives as \`unverified\`; an origin is provenance, never endorsement (ADR 0029).`,
    '',
    `## Proposed (${input.proposed.length})`,
    '',
    ...proposedSection(input.proposed),
    '',
    '## Could not fetch',
    '',
    ...listOrNone(
      input.unreachable.map((entry) => `- ${entry.url} — ${escapeMarkdown(entry.reason)}`),
      'Every candidate fetched.'
    ),
    '',
    '## Origins recomputed',
    '',
    ...listOrNone(
      input.originUpdates.map((entry) => `- \`${entry.slug}\`: ${entry.origins.join(', ')}`),
      'No existing entry gained an origin.'
    ),
    '',
    '## Blocked upstream',
    '',
    ...listOrNone(
      input.blocked.map((entry) => `- \`${entry.slug}\` — ${escapeMarkdown(entry.reason)}`),
      'Nothing in the registry appears on an upstream blocked list.'
    ),
    '',
    '## Reviewer checklist',
    '',
    REVIEWER_CHECKLIST,
    ''
  ].join('\n')
}
