import { afterEach, describe, expect, it, vi } from 'vitest'
import { now } from '@/lib/clock'

/** A page is kept until the next deployment, so its clock is the index's and not the render's (ADR 0048). */
const INDEXED = new Date('2026-10-18T11:44:00.000Z')

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('now', () => {
  it('is when the catalogue was last indexed', () => {
    vi.stubEnv('ALTSHELF_NOW', '')

    expect(now(INDEXED)).toEqual(INDEXED)
  })

  it('is ALTSHELF_NOW when it is set outside production', () => {
    vi.stubEnv('ALTSHELF_NOW', '2026-10-19T09:00:00Z')

    expect(now(INDEXED)).toEqual(new Date('2026-10-19T09:00:00.000Z'))
  })

  it('ignores ALTSHELF_NOW in production', () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    vi.stubEnv('ALTSHELF_NOW', '2026-10-19T09:00:00Z')

    expect(now(INDEXED)).toEqual(INDEXED)
  })

  // `next start` sets NODE_ENV to production, and the end-to-end suite runs against it.
  it('honours it on a production build that is not the production deployment', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ALTSHELF_NOW', '2026-10-19T09:00:00Z')

    expect(now(INDEXED)).toEqual(new Date('2026-10-19T09:00:00.000Z'))
  })

  it('throws on a value that is not a date', () => {
    vi.stubEnv('ALTSHELF_NOW', 'yesterday')

    expect(() => now(INDEXED)).toThrow(TypeError)
  })
})
