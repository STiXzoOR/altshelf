import { describe, expect, it } from 'vitest'
import { isAuthorised } from '../../lib/cron-auth.ts'

const request = (header?: string) =>
  new Request('https://altshelf.app/api/cron/index', header === undefined ? {} : { headers: { authorization: header } })

describe('isAuthorised', () => {
  it('accepts the configured secret', () => {
    expect(isAuthorised(request('Bearer correct-horse'), 'correct-horse')).toBe(true)
  })

  it('refuses a request with no Authorization header', () => {
    expect(isAuthorised(request(), 'correct-horse')).toBe(false)
  })

  it('refuses a wrong secret', () => {
    expect(isAuthorised(request('Bearer wrong'), 'correct-horse')).toBe(false)
  })

  it('refuses a secret that is merely a prefix of the right one', () => {
    expect(isAuthorised(request('Bearer correct'), 'correct-horse')).toBe(false)
  })

  it('refuses a scheme that is not Bearer', () => {
    expect(isAuthorised(request('Basic correct-horse'), 'correct-horse')).toBe(false)
  })

  // Without this, an unset secret in an environment that forgot to configure one would let anyone start an
  // indexing run — a route with no secret must be closed, not open.
  it('refuses everything when no secret is configured', () => {
    expect(isAuthorised(request('Bearer anything'), undefined)).toBe(false)
    expect(isAuthorised(request('Bearer '), '')).toBe(false)
  })

  it('refuses an empty bearer value', () => {
    expect(isAuthorised(request('Bearer '), 'correct-horse')).toBe(false)
  })
})
