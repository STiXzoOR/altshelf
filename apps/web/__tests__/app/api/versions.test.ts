import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/versions/route'
import { resetCatalog, stubCatalog } from '../../helpers/catalog.ts'
import { resetHub, stubHub } from '../../helpers/hub.ts'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog.ts')
  return { repository: helpers.currentRepository }
})

const DELTA = 'com.rileytestut.Delta'
const ask = async (query: string): Promise<Response> =>
  await GET(new Request(`https://altshelf.app/api/versions${query}`))

afterEach(() => {
  resetHub()
  resetCatalog()
})

describe('/api/versions', () => {
  it('answers the recommended copy’s versions, newest first, with what a history shows and no address', async () => {
    stubHub({
      versions: async () => [
        {
          version: '2',
          build: '20',
          date: '2026-09-01T00:00:00.000Z',
          notes: 'New.',
          size: 9,
          downloadUrl: 'https://x'
        },
        { version: '1' }
      ]
    })
    const response = await ask(`?app=${DELTA}`)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      versions: [
        { version: '2', build: '20', date: '2026-09-01T00:00:00.000Z', notes: 'New.', size: 9 },
        { version: '1' }
      ]
    })
  })

  it('answers one source’s own', async () => {
    stubCatalog({ versions: async (slug) => (slug === 'stix' ? [{ version: '1.7' }] : []) })

    expect(await (await ask(`?app=${DELTA}&source=stix`)).json()).toEqual({ versions: [{ version: '1.7' }] })
  })

  it.each(['?app=com.example.nothing', `?app=${DELTA}&source=nobody`])(
    'has nothing for an app that is not there: %s',
    async (query) => {
      const response = await ask(query)

      expect(response.status).toBe(404)
      expect(response.headers.get('cache-control')).toBe('no-store')
    }
  )

  it('refuses a request that names no app', async () => {
    expect((await ask('')).status).toBe(400)
  })
})
