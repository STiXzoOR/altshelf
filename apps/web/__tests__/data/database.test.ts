import { describe, expect, it } from 'vitest'
import { databaseUrl } from '@/data/database'
import { env } from '@/env'

describe('the data layer configuration', () => {
  it('takes the connection string from the validated environment', () => {
    // Not from `process.env`. A call site that reads the raw environment is one the boot check cannot cover, and
    // there is no missing case left to test for: §10's validation refuses to let the process start without it.
    expect(databaseUrl()).toBe(env.DATABASE_URL)
    expect(databaseUrl()).not.toBe('')
  })
})
