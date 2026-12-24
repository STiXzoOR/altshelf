import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetShared, readShared } from '@/lib/shared'
import { keepShared } from '@/lib/worker/share'
import { stubCaches } from '../../helpers/caches'

const post = (fields: Record<string, string>): Request =>
  new Request('https://altshelf.app/share', { method: 'POST', body: new URLSearchParams(fields) })

beforeEach(stubCaches)
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a link shared to the installed app', () => {
  it('is kept on the device, and the page that reads it opens at an address that does not name it', async () => {
    const answer = await keepShared(post({ title: 'A source', text: 'https://example.com/apps.json' }))

    expect(answer.status).toBe(303)
    expect(answer.headers.get('location')).toBe('/share')
    expect(await readShared()).toEqual({ title: 'A source', text: 'https://example.com/apps.json' })
  })

  it('is there until it is forgotten', async () => {
    await keepShared(post({ url: 'https://example.com/apps.json' }))
    expect(await readShared()).toEqual({ url: 'https://example.com/apps.json' })
    await forgetShared()

    expect(await readShared()).toBeUndefined()
  })

  it('takes the place of the one before it', async () => {
    await keepShared(post({ url: 'https://example.com/one.json' }))
    await keepShared(post({ url: 'https://example.com/two.json' }))

    expect(await readShared()).toEqual({ url: 'https://example.com/two.json' })
  })

  it('opens the page all the same when nothing can be read or kept', async () => {
    vi.stubGlobal('caches', { open: () => Promise.reject(new Error('no room')) })

    expect((await keepShared(post({ url: 'https://example.com/one.json' }))).status).toBe(303)
  })
})
