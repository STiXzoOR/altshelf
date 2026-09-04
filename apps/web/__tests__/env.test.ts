import { describe, expect, it } from 'vitest'
import { parseEnv } from '../env.ts'

const complete = {
  DATABASE_URL: 'postgres://user:pw@host/db',
  CRON_SECRET: 'x'.repeat(32),
  GITHUB_APP_ID: '123456',
  GITHUB_APP_PRIVATE_KEY: '-----BEGIN RSA PRIVATE KEY-----\nabc\n-----END RSA PRIVATE KEY-----',
  GITHUB_APP_INSTALLATION_ID: '7891011'
}

describe('the environment', () => {
  it('accepts a complete environment', () => {
    expect(() => parseEnv(complete)).not.toThrow()
  })

  it.each(Object.keys(complete))('refuses a boot with %s missing', (key) => {
    // §10: validated at boot by @t3-oss/env-nextjs. A deploy that is missing a secret should fail on the deploy,
    // not on the first submission six hours later.
    expect(() => parseEnv({ ...complete, [key]: undefined })).toThrow()
  })

  it('refuses a private key that is not a key', () => {
    expect(() => parseEnv({ ...complete, GITHUB_APP_PRIVATE_KEY: 'hunter2' })).toThrow()
  })

  it('names the missing variable in the error, so a deploy log says what to add', () => {
    expect(() => parseEnv({ ...complete, CRON_SECRET: undefined })).toThrow(/CRON_SECRET/)
  })
})
