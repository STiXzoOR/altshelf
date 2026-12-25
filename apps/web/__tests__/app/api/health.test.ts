import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetHub, stubHub } from '../../helpers/hub.ts'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const health = await import('@/app/api/health/route')

afterEach(() => {
  resetHub()
})

describe('the health route', () => {
  it('reports the database and the last index run', async () => {
    const body = await health.GET().then(async (response) => response.json())

    expect(body).toMatchObject({ database: 'ok', lastIndexedAt: expect.any(String) })
  })

  it('names its deployment, which is how the deploy workflow tells the new one from the old', async () => {
    vi.stubEnv('ALTSHELF_DEPLOYMENT_ID', '29481234567-1')
    expect(await (await health.GET()).json()).toMatchObject({ deployment: '29481234567-1' })

    // One that Vercel built has no name of ours.
    vi.stubEnv('ALTSHELF_DEPLOYMENT_ID', undefined)
    expect(await (await health.GET()).json()).not.toHaveProperty('deployment')
    vi.unstubAllEnvs()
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
