import { HeadersAdapter } from 'next/dist/server/web/spec-extension/adapters/headers'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The submit limit through the real `@vercel/firewall`, with the headers as Next hands them to an action.
 *
 * The library asks the firewall over the site's own address. What it asks, and what an answer or a failure does to the
 * submission, is what a mock of it would hide.
 */
const ADDRESS = '203.0.113.7'
const RULE = 'https://altshelf.app/.well-known/vercel/rate-limit-api/submit'

interface BotVerdict {
  isBot: boolean
}

const botCheck = vi.fn<() => Promise<BotVerdict>>()
vi.mock('botid/server', () => ({ checkBotId: botCheck }))
vi.mock('next/headers', () => ({
  headers: async () =>
    HeadersAdapter.seal(
      HeadersAdapter.from({
        host: 'altshelf.app',
        'x-real-ip': ADDRESS,
        'x-forwarded-for': ADDRESS,
        'next-action': 'abc',
        cookie: 'NEXT_LOCALE=de'
      })
    )
}))

const action = await import('@/actions/submit-source')

const VERCEL_REQUEST_CONTEXT = Symbol.for('@vercel/request-context')
const server = setupServer()
const logged = vi.spyOn(console, 'error')

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})
beforeEach(() => {
  // Outside production the library asks nobody.
  vi.stubEnv('NODE_ENV', 'production')
  Object.defineProperty(globalThis, VERCEL_REQUEST_CONTEXT, { value: { get: () => ({}) }, configurable: true })
  botCheck.mockReset().mockResolvedValue({ isBot: true })
  logged.mockReset().mockReturnValue()
})
afterEach(() => {
  server.resetHandlers()
  vi.unstubAllEnvs()
  delete (globalThis as Record<symbol, unknown>)[VERCEL_REQUEST_CONTEXT]
})
afterAll(() => {
  server.close()
  logged.mockRestore()
})

const submit = async () => action.submitSource({})

describe('the limit on submissions', () => {
  it('is asked of the rule "submit" on the site’s own address, for the visitor’s', async () => {
    const asked: Request[] = []
    server.use(
      http.get(RULE, ({ request }) => {
        asked.push(request)
        return new HttpResponse(null, { status: 429 })
      })
    )

    expect(await submit()).toEqual({ ok: false, reason: 'rate-limited' })
    expect(asked).toHaveLength(1)
    expect(asked[0]?.headers.get('x-vercel-rate-limit-api')).toBe('submit')
    expect(asked[0]?.headers.get('x-vercel-rate-limit-key')).toMatch(new RegExp(`^${ADDRESS}-`))
    expect(botCheck).not.toHaveBeenCalled()
    expect(logged).not.toHaveBeenCalled()
  })

  it('lets a visitor inside it go on to BotID', async () => {
    server.use(http.get(RULE, () => new HttpResponse(null, { status: 204 })))

    expect(await submit()).toEqual({ ok: false, reason: 'bot' })
    expect(logged).not.toHaveBeenCalled()
  })

  it.each([
    ['an answer it does not know', () => new HttpResponse(null, { status: 308 }), '308'],
    ['no such rule', () => new HttpResponse(null, { status: 404 }), 'not-found'],
    ['no answer at all', () => HttpResponse.error(), 'fetch']
  ])('goes on to BotID after %s, and says why in the log', async (_, answer, reason) => {
    vi.spyOn(console, 'warn').mockReturnValue()
    server.use(http.get(RULE, answer))

    expect(await submit()).toEqual({ ok: false, reason: 'bot' })
    expect(logged).toHaveBeenCalledTimes(1)
    expect(String(logged.mock.calls[0])).toContain(reason)
    expect(String(logged.mock.calls[0])).not.toContain(ADDRESS)
  })

  it('refuses when the firewall blocks the question, and says so in the log', async () => {
    server.use(http.get(RULE, () => new HttpResponse(null, { status: 403 })))

    expect(await submit()).toEqual({ ok: false, reason: 'rate-limited' })
    expect(String(logged.mock.calls[0])).toContain('blocked')
  })
})
