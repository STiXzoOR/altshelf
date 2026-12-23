/**
 * The browser's check of a submission, so a mistake is answered beside its field and not after a round trip.
 *
 * The schema and its resolver would do it, at 16.66 KB gzipped for four fields (ADR 0016). The schema runs on the server
 * alone, and this gives the same answers from the same rules: `check.test.ts` holds the two to one answer over every
 * kind of value a form can send.
 */
import type { Resolver } from 'react-hook-form'
import { FEED_HOSTNAME, FEED_PROTOCOL, GITHUB_HANDLE, NOTES_LIMIT, REFUSALS, RELATIONSHIPS } from './rules.ts'
import type { SubmitFormValues, SubmitInput } from './schema.ts'

type Refusals = Partial<Record<keyof typeof REFUSALS, string>>

export type SubmissionCheck = { values: SubmitInput; errors: Refusals } | { values: null; errors: Refusals }

/** The address as the server will read it, or null when it is not one a feed can be at. */
function feedAddress(typed: string | undefined): string | null {
  const address = (typed ?? '').trim()
  try {
    const url = new URL(address)
    const isFeed = FEED_HOSTNAME.test(url.hostname) && FEED_PROTOCOL.test(url.protocol.slice(0, -1))
    // A URL is read without its tabs and line breaks, so it is sent without them too.
    return isFeed ? address.replaceAll(/[\t\n\r]/g, '') : null
  } catch (error) {
    if (error instanceof TypeError) {
      return null
    }
    throw error
  }
}

export function checkSubmission(typed: Partial<SubmitFormValues>): SubmissionCheck {
  const url = feedAddress(typed.url)
  const handle = typed.handle === '' ? undefined : typed.handle
  const notes = typed.notes === '' ? undefined : typed.notes
  const relationship = RELATIONSHIPS.find((name) => name === typed.relationship)

  const errors: Refusals = {}
  if (url === null) {
    errors.url = REFUSALS.url
  }
  if (handle !== undefined && !GITHUB_HANDLE.test(handle)) {
    errors.handle = REFUSALS.handle
  }
  if (relationship === undefined) {
    errors.relationship = REFUSALS.relationship
  }
  if (notes !== undefined && [...notes].length > NOTES_LIMIT) {
    errors.notes = REFUSALS.notes
  }

  return url === null || relationship === undefined || Object.keys(errors).length > 0
    ? { values: null, errors }
    : { values: { url, handle, relationship, notes }, errors }
}

/** The check as react-hook-form asks for it. */
export const submitResolver: Resolver<SubmitFormValues, unknown, SubmitInput> = (typed) => {
  const check = checkSubmission(typed)
  if (check.values !== null) {
    return { values: check.values, errors: {} }
  }
  return {
    values: {},
    errors: Object.fromEntries(
      Object.entries(check.errors).map(([name, message]) => [name, { type: 'invalid', message }])
    )
  }
}
