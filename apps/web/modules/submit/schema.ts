/**
 * What a submission is allowed to say, once.
 *
 * The same object validates in the browser through the resolver and again inside the server action. Two schemas
 * drift, and the one that drifts is always the server's (`docs/patterns/forms.md`, spec §10). Every rule here is a
 * refusal the action would otherwise have to make later and more expensively: a non-HTTPS URL would be refused by
 * the fetcher after a DNS query, a URL in the handle field would end up in a pull request body as a name.
 *
 * Optional fields accept the empty string an untouched form control sends, and turn it into "absent", so neither
 * side has to remember which of the two spellings means nothing was said.
 */
import * as z from 'zod'

/** GitHub's own rule: alphanumerics and single interior hyphens, at most 39 characters. No `@`, no URL. */
const GITHUB_HANDLE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

export const RELATIONSHIPS = ['developer', 'community', 'found'] as const

/** An optional text field: the empty string an untouched control sends becomes `undefined`. */
const optionalText = <T extends z.ZodType<string>>(schema: T) =>
  z
    .union([z.literal(''), schema])
    .optional()
    .transform((value) => (value === '' ? undefined : value))

export const submitSchema = z.strictObject({
  url: z.url({
    protocol: /^https$/,
    hostname: z.regexes.domain,
    error: 'must be an HTTPS address, like https://example.com/source.json'
  }),
  handle: optionalText(z.string().regex(GITHUB_HANDLE, 'must be a GitHub username on its own, without @ or a link')),
  relationship: z.enum(RELATIONSHIPS, { error: 'choose one' }),
  notes: optionalText(z.string().max(500, 'must be five hundred characters or fewer'))
})

/** What the action receives: the parsed shape, optional fields absent rather than empty. */
export type SubmitInput = z.output<typeof submitSchema>

/** What the form holds: the same fields before parsing, where an untouched control is the empty string. */
export type SubmitFormValues = z.input<typeof submitSchema>
