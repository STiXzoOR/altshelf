/**
 * What a submission may say: the patterns, the limit and the words of each refusal.
 *
 * Said once, for the two that read them. `schema.ts` is the server's and has the last word; `check.ts` is the
 * browser's, which has no schema library to run.
 */

/** A name with a dot in it and a top-level domain. No address, no `localhost`: neither has a feed for anybody else. */
export const FEED_HOSTNAME = /^(?=.{1,253}$)([a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i

export const FEED_PROTOCOL = /^https$/

/** GitHub's own rule: alphanumerics and single interior hyphens, at most 39 characters. No `@`, no URL. */
export const GITHUB_HANDLE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

export const RELATIONSHIPS = ['developer', 'community', 'found'] as const

/** In code points, so a character outside the basic plane is one. */
export const NOTES_LIMIT = 500

export const REFUSALS = {
  url: 'must be an HTTPS address, like https://example.com/source.json',
  handle: 'must be a GitHub username on its own, without @ or a link',
  relationship: 'choose one',
  notes: 'must be five hundred characters or fewer'
} as const
