import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetHub, stubHub } from '../../helpers/hub.ts'

const rateLimited: { value: boolean | 'throws' } = { value: false }

vi.mock('@vercel/firewall', () => ({
  checkRateLimit: async () => {
    if (rateLimited.value === 'throws') {
      // What it actually does off Vercel: it cannot identify the caller and gives up rather than guessing.
      throw new Error('Could not determine rate limit key')
    }
    return { rateLimited: rateLimited.value, error: undefined }
  }
}))

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const health = await import('@/app/api/health/route')
const search = await import('@/app/api/v1/search/route')

const request = (path: string): Request => new Request(`https://altshelf.app${path}`)

afterEach(() => {
  resetHub()
  rateLimited.value = false
})

describe('the health route', () => {
  it('reports the database and the last index run', async () => {
    const body = await health.GET().then(async (response) => response.json())

    expect(body).toMatchObject({ database: 'ok', lastIndexedAt: expect.any(String) })
  })

  it('says so when the database cannot be read, rather than answering ok', async () => {
    stubHub({
      lastIndexedAt: async () => {
        throw new Error('connection refused')
      }
    })
    const response = await health.GET()

    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ database: 'unreachable' })
  })

  it('says so when a secret is missing, because the build no longer checks for one', async () => {
    // Production is built where its secrets are not, so the first place that can miss one is the running site. The
    // deploy workflow asks this route before it calls a deployment good.
    vi.resetModules()
    // Continuous integration sets the escape for the whole job; a deployment never does.
    vi.stubEnv('SKIP_ENV_VALIDATION', undefined)
    vi.stubEnv('GITHUB_APP_ID', undefined)
    const logged = vi.spyOn(console, 'error').mockReturnValue()
    const response = await (await import('@/app/api/health/route')).GET()

    expect(response.status).toBe(503)
    expect(await response.json()).toMatchObject({ configuration: 'incomplete' })
    // The name goes to the log, where the maintainer is. The public answer names nothing.
    expect(String(logged.mock.calls[0]?.[0])).toContain('GITHUB_APP_ID')

    vi.unstubAllEnvs()
    logged.mockRestore()
  })

  it('is never cached, because a cached health check reports the past', async () => {
    expect((await health.GET()).headers.get('cache-control')).toBe('no-store')
  })
})

describe('rate limiting', () => {
  it('answers 429 and says when to come back', async () => {
    rateLimited.value = true
    const response = await search.GET(request('/api/v1/search?q=a'))

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).not.toBeNull()
  })

  it('answers normally when the caller is inside the limit', async () => {
    expect((await search.GET(request('/api/v1/search?q=delta'))).status).toBe(200)
  })

  it('answers rather than failing when the firewall cannot identify the caller', async () => {
    // It throws off Vercel and in local development, where there is no client IP header. A rate limiter that
    // takes the endpoint down when it cannot do its own job has turned an availability feature into an outage.
    rateLimited.value = 'throws'

    expect((await search.GET(request('/api/v1/search?q=delta'))).status).toBe(200)
  })
})
