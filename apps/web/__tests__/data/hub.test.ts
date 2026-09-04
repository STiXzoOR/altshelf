import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfigurationError } from '@/data/database'
import { hub } from '@/data/hub'

/** Accepted by the driver and never connected to: nothing here issues a query. */
const SOMEWHERE = 'postgres://reader:secret@db.example.invalid/altshelf'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('the hub repository', () => {
  it('refuses to boot without a database', () => {
    // The hub has no answer at all without one: a home page with no shelves reads as an empty catalogue rather
    // than as a deploy that never got its environment.
    vi.stubEnv('DATABASE_URL', '')

    expect(() => hub()).toThrow(ConfigurationError)
    expect(() => hub()).toThrow(/DATABASE_URL/)
  })

  it('answers every question the hub asks, and no more', () => {
    vi.stubEnv('DATABASE_URL', SOMEWHERE)

    // Deliberately a separate seam from `repository()`. Single-source mode has to satisfy that one and has no
    // answer to any of these, so keeping them apart is what stops the interface it must implement growing.
    expect(Object.keys(hub()).toSorted()).toEqual([
      'bundleIds',
      'canonicalApp',
      'categories',
      'directory',
      'lastIndexedAt',
      'news',
      'search',
      'shelves',
      'versions'
    ])
  })
})
