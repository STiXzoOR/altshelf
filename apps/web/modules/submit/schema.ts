/**
 * What a submission is allowed to say, as the server reads it.
 *
 * The server action parses every submission with this, whatever the browser made of it. Every rule here is a refusal
 * the action would otherwise have to make later and more expensively: a non-HTTPS URL would be refused by the fetcher
 * after a DNS query, a URL in the handle field would end up in a pull request body as a name (spec §10).
 *
 * The browser takes only its types from here. Its own check is `check.ts`, from the same `rules.ts`, because the
 * library and its resolver are 16.66 KB gzipped that a visitor would download to validate four fields (ADR 0016).
 *
 * Optional fields accept the empty string an untouched form control sends, and turn it into "absent", so neither
 * side has to remember which of the two spellings means nothing was said.
 */
import * as z from 'zod/mini'
import { FEED_HOSTNAME, FEED_PROTOCOL, GITHUB_HANDLE, NOTES_LIMIT, REFUSALS, RELATIONSHIPS } from './rules.ts'

/** An optional text field: the empty string an untouched control sends becomes `undefined`. */
const optionalText = <T extends z.ZodMiniType<string>>(schema: T) =>
  z.pipe(
    z.optional(z.union([z.literal(''), schema])),
    z.transform((value) => (value === '' ? undefined : value))
  )

export const submitSchema = z.strictObject({
  url: z.url({
    protocol: FEED_PROTOCOL,
    hostname: FEED_HOSTNAME,
    error: REFUSALS.url
  }),
  handle: optionalText(z.string().check(z.regex(GITHUB_HANDLE, REFUSALS.handle))),
  relationship: z.enum(RELATIONSHIPS, { error: REFUSALS.relationship }),
  notes: optionalText(z.string().check(z.maxLength(NOTES_LIMIT, REFUSALS.notes)))
})

/** What the action receives: the parsed shape, optional fields absent rather than empty. */
export type SubmitInput = z.output<typeof submitSchema>

/** What the form holds: the same fields before parsing, where an untouched control is the empty string. */
export type SubmitFormValues = z.input<typeof submitSchema>
