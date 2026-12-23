import { afterEach, describe, expect, it, vi } from 'vitest'

const load = async () => {
  vi.resetModules()
  return (await import('../next.config.ts')).default
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("a deployment's identity", () => {
  it('is the one the deploy workflow gives it, so the build and Vercel agree on which deployment a tab came from', async () => {
    vi.stubEnv('ALTSHELF_DEPLOYMENT_ID', '29481234567-1')
    expect(await load()).toMatchObject({ deploymentId: '29481234567-1' })
  })

  it("is left to Vercel for a preview, which is built there and has Vercel's own", async () => {
    vi.stubEnv('ALTSHELF_DEPLOYMENT_ID', undefined)
    expect((await load()).deploymentId).toBeUndefined()
  })
})
