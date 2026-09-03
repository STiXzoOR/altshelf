import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfigurationError } from '@/data/database'
import { repository } from '@/data/repository'

/** Accepted by the driver and never connected to: nothing here issues a query. */
const SOMEWHERE = 'postgres://reader:secret@db.example.invalid/altshelf'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('the catalogue repository', () => {
  it('refuses to boot without a database', () => {
    vi.stubEnv('DATABASE_URL', '')

    // A storefront that renders empty because nothing configured the database reads as a source with no apps,
    // which is a support question rather than a deploy error. Failing loudly is the cheaper failure.
    expect(() => repository()).toThrow(ConfigurationError)
    expect(() => repository()).toThrow(/DATABASE_URL/)
  })

  it('answers every question a storefront asks', () => {
    vi.stubEnv('DATABASE_URL', SOMEWHERE)

    // The seam's whole surface. A sixth method is a decision rather than an addition: it is what a second
    // implementation would have to satisfy, and what a page is allowed to depend on.
    expect(Object.keys(repository()).toSorted()).toEqual(['app', 'listings', 'news', 'source', 'versions'])
  })
})
