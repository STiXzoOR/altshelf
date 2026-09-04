import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetHub, stubHub } from '../../helpers/hub.ts'

const rateLimited = { value: false }

vi.mock('@vercel/firewall', () => ({
  checkRateLimit: async () => ({ rateLimited: rateLimited.value, error: undefined })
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
})
