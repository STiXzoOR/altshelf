import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/qr/route'
import { qrSvg } from '@/lib/qr'

const rateLimited = { value: false }

vi.mock('@vercel/firewall', () => ({
  checkRateLimit: async () => ({ rateLimited: rateLimited.value, error: undefined })
}))

afterEach(() => {
  rateLimited.value = false
})

const ask = async (path?: string): Promise<Response> =>
  await GET(new Request(`https://altshelf.app/api/qr${path === undefined ? '' : `?path=${encodeURIComponent(path)}`}`))

describe('/api/qr', () => {
  it.each(['/apps/com.rileytestut.Delta', '/de/sources/altstore', '/sources/stix/apps/com.rileytestut.Delta'])(
    'draws the address of a page here: %s',
    async (path) => {
      const response = await ask(path)

      expect(response.status).toBe(200)
      expect(response.headers.get('content-type')).toBe('image/svg+xml')
      expect(response.headers.get('x-content-type-options')).toBe('nosniff')
      expect(await response.text()).toBe(qrSvg(`https://altshelf.app${path}`))
    }
  )

  // It would put our mark on somebody else's address.
  it.each([
    'https://evil.example',
    '//evil.example/apps/x',
    '@evil.example/apps/x',
    String.raw`/\evil.example/apps/x`,
    '/apps/x?next=https://evil.example',
    '/apps/x#y',
    '/apps/../submit',
    '/apps/%2e%2e/submit',
    '/apps/',
    '/submit',
    '/',
    '',
    `/apps/${'x'.repeat(600)}`
  ])('refuses what is no app or source page: %s', async (path) => {
    const response = await ask(path)

    expect(response.status).toBe(400)
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('answers 429 to a caller that asks too often, and says when to come back', async () => {
    rateLimited.value = true
    const response = await ask('/apps/com.rileytestut.Delta')

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).not.toBeNull()
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('refuses a request with no path', async () => {
    expect((await ask()).status).toBe(400)
  })
})
