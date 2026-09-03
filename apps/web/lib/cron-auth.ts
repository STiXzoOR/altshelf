/**
 * Whether a request may start an indexing run.
 *
 * Its own module because it is the whole security of the cron route (spec §12: "the cron route requires the bearer
 * secret and is not linked anywhere"), and a route handler is awkward to test exhaustively while a predicate is
 * not.
 *
 * The comparison is constant-time. A `===` on a secret leaks its length and then its prefix to anyone willing to
 * measure, and this route is reachable from the internet by anyone who guesses the path.
 */
import { timingSafeEqual } from 'node:crypto'

export function isAuthorised(request: Request, secret: string | undefined): boolean {
  // An environment with no secret configured must be closed, not open. Defaulting the other way would mean a
  // forgotten variable silently published the ability to start a run.
  if (secret === undefined || secret === '') {
    return false
  }

  const header = request.headers.get('authorization')
  if (header === null || !header.startsWith('Bearer ')) {
    return false
  }

  const offered = Buffer.from(header.slice('Bearer '.length))
  const expected = Buffer.from(secret)

  // `timingSafeEqual` throws on a length mismatch, which would itself be a timing signal, so the lengths are
  // compared first and a mismatch is simply false.
  if (offered.length !== expected.length) {
    return false
  }

  return timingSafeEqual(offered, expected)
}
