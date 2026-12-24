/**
 * The bodies of the pull requests the App opens: one for a submission, one for a discovery run.
 *
 * A pull request body is a document a maintainer is about to trust, and a submission carries text a stranger typed.
 * Everything from a feed, a form or a strange server is written through `inline`, on the one line it was given, or, for
 * the submitter's notes, escaped and quoted. An address goes through `addressText` or `idText`. So nothing that is not
 * ours can become a heading, a link, a mention or a ticked box in the reviewer's own checklist (`docs/patterns/forms.md`,
 * spec §12).
 *
 * The body is also machine-read. Spec §10 refuses a submission that an open pull request already proposes, found
 * "by `id:` in the body", so every body carries one line of the exact form `- id: <normalised id>` per source it
 * proposes, under the heading that proposes them, and `idsFromBody` is the one reader of that line. Nothing else in the
 * body has a fixed shape.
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

/** A character with no width. GitHub looks for a name after `@` and a number after `#`, and finds neither past one. */
const ZERO_WIDTH_SPACE = '\u200B'

/**
 * Backslash-escapes every ASCII punctuation character Markdown gives a meaning to.
 *
 * The whole set rather than the few that "matter", because which ones matter depends on where the text lands: `|`
 * only inside a table, `-` only at the start of a line, `#` only after a newline. Escaping all of them costs nothing
 * — GitHub drops the backslashes when it renders — and means the caller never has to know where the text is going.
 *
 * GitHub finds a mention and an issue's number in the text it has already rendered, where the backslash is gone, so
 * those two are broken with a character nobody sees.
 */
export function escapeMarkdown(text: string): string {
  return text
    .replaceAll(/[\\`*_{}[\]()#+\-.!|<>~&$=]/g, String.raw`\$&`)
    .replaceAll('@', `@${ZERO_WIDTH_SPACE}`)
    .replaceAll(/#(?=\d)/g, `#${ZERO_WIDTH_SPACE}`)
}

/** Text that is not ours, for a list item or a table cell: escaped, and on one line whatever line ends it holds. */
export const inline = (text: string): string => escapeMarkdown(text.replaceAll(/\s+/g, ' ').trim())

/** Every line end Markdown knows. A lone carriage return is one. */
const LINE_END = /\r\n|\n|\r/

/**
 * Turns text into a quote block, one `> ` per line including blank ones.
 *
 * A blank line without the marker ends the block, and everything after it would be parsed as the document's own
 * Markdown again — which is exactly the escape a two-paragraph note would otherwise get.
 */
export function quote(text: string): string {
  return text
    .split(LINE_END)
    .map((line) => `> ${line}`)
    .join('\n')
}

/** An address as a link to itself, in which Markdown reads nothing. `new URL()` leaves no space and no `<` or `>` in one. */
const addressText = (url: string): string => `<${url}>`

/** An id as text. Only what its path may hold and Markdown would read is escaped, so an ordinary id stands as it is. */
const idText = (id: string): string =>
  id.replaceAll(/[*_[\]()!|~&$]/g, String.raw`\$&`).replaceAll('@', `@${ZERO_WIDTH_SPACE}`)

/** The id again. None holds a backslash or the invisible space, because `new URL()` rewrites both. */
const idFrom = (text: string): string => text.replaceAll(/[\\\u200B]/g, '')

/** The heading each template proposes its sources under. */
const PROPOSING_HEADING = /^## (?:Source|Proposed \(\d+\))$/

const ID_LINE = /^- id: (\S+)$/

/**
 * The ids a body proposes, in order: the `- id:` lines under its first proposing heading, which is all the two templates
 * write. A line anywhere else is not ours and is not believed.
 */
export function idsFromBody(body: string): string[] {
  const lines = body.split(LINE_END)
  const start = lines.findIndex((line) => PROPOSING_HEADING.test(line))
  if (start === -1) {
    return []
  }
  const section = lines.slice(start + 1)
  const end = section.findIndex((line) => line.startsWith('## '))

  return section.slice(0, end === -1 ? section.length : end).flatMap((line) => {
    const id = ID_LINE.exec(line)?.[1]
    return id === undefined ? [] : [idFrom(id)]
  })
}

const RELATIONSHIP_WORDING: Record<Relationship, string> = {
  developer: 'the developer of these apps',
  community: 'a member of the community who knows the publisher',
  found: 'someone who found it and thought it belonged here'
}

const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`

/** An identifier as code when it is one. A feed may put anything in its place, and that is text like any other. */
const identifierText = (bundleId: string): string => (/^[\w.-]+$/.test(bundleId) ? `\`${bundleId}\`` : inline(bundleId))

function appsTable(apps: readonly SubmissionApp[]): string {
  const rows = apps.slice(0, TABLED_APPS).map((app) => `| ${inline(app.name)} | ${identifierText(app.bundleId)} |`)
  const table = ['| Name | Bundle identifier |', '| --- | --- |', ...rows].join('\n')
  const rest = apps.length - TABLED_APPS
  return rest > 0 ? `${table}\n\n…and ${rest} more.` : table
}

function warningsList(warnings: readonly string[]): string {
  return warnings.length === 0
    ? 'None. The feed parsed without repair.'
    : warnings.map((warning) => `- ${inline(warning)}`).join('\n')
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
    `- name: ${inline(input.name)}`,
    `- url: ${addressText(input.url)}`,
    `- id: ${idText(input.id)}`,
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
 * `new URL()` leaves a few characters alone that end something here, in the path or in the query: the pipe ends the cell,
 * a parenthesis the link, and a backtick starts a code span that swallows both. Percent-encoding them is the whole
 * difference between a link and a broken row.
 */
const linkTarget = (url: string): string =>
  url.replaceAll(/[|()`\\]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)

function proposedSection(proposed: readonly DiscoveryProposal[]): string[] {
  if (proposed.length === 0) {
    return ['Nothing new. Every candidate the directories listed is already in the registry, declined, or pending.']
  }
  const rows = proposed.map(
    (source) =>
      `| [${inline(source.name)}](${linkTarget(source.url)}) \`${source.slug}\` | ${source.appCount} | ${source.kind} |`
  )
  const ids = proposed.map((source) => `- id: ${idText(source.id)}`)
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
      input.unreachable.map((entry) => `- ${addressText(entry.url)} — ${inline(entry.reason)}`),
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
      input.blocked.map((entry) => `- \`${entry.slug}\` — ${inline(entry.reason)}`),
      'Nothing in the registry appears on an upstream blocked list.'
    ),
    '',
    '## Reviewer checklist',
    '',
    REVIEWER_CHECKLIST,
    ''
  ].join('\n')
}
