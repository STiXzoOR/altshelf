import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

interface RateLimitVerdict {
  rateLimited: boolean
}

interface BotVerdict {
  isBot: boolean
}

const rateLimit = vi.fn<() => Promise<RateLimitVerdict>>()
const botCheck = vi.fn<() => Promise<BotVerdict>>()

vi.mock('@vercel/firewall', () => ({ checkRateLimit: rateLimit }))
vi.mock('botid/server', () => ({ checkBotId: botCheck }))
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': '203.0.113.7' }) }))

const action = await import('@/actions/submit-source')

const valid = { url: 'https://feed.example/source.json', relationship: 'found' }

beforeEach(() => {
  rateLimit.mockReset()
  botCheck.mockReset()
  rateLimit.mockResolvedValue({ rateLimited: false })
  botCheck.mockResolvedValue({ isBot: false })
})

/**
 * The action is glue: it wires the real rate limiter, bot check, registry, App client and fetcher into the flow
 * `run.test.ts` covers. What is tested here is the wiring and its order — that the two cheap refusals come from
 * the platform's own checks, with the rate limit named as §10 names it, before anything else is touched.
 */
describe('submitSource', () => {
  it('is a server action, so the private key never reaches a client bundle', () => {
    const source = readFileSync(join(import.meta.dirname, '../../actions/submit-source.ts'), 'utf8')
    expect(source.startsWith("'use server'")).toBe(true)
  })

  it('asks the firewall for the submit limit first, and answers rate-limited when it says so', async () => {
    rateLimit.mockResolvedValue({ rateLimited: true })

    expect(await action.submitSource(valid)).toEqual({ ok: false, reason: 'rate-limited' })
    expect(rateLimit).toHaveBeenCalledWith('submit', expect.objectContaining({ headers: expect.any(Headers) }))
    expect(botCheck).not.toHaveBeenCalled()
  })

  it('refuses what BotID says is a bot, before validating anything', async () => {
    botCheck.mockResolvedValue({ isBot: true })

    expect(await action.submitSource({ nonsense: true })).toEqual({ ok: false, reason: 'bot' })
  })
})
