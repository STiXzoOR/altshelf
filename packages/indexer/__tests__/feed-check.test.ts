import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { checkFeed } from '../src/feed-check.ts'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const lookup = async () => ['93.184.216.34']

describe('checkFeed', () => {
  it('passes a feed that fetches and parses', async () => {
    server.use(
      http.get('https://good.example/source.json', () => HttpResponse.text(JSON.stringify({ name: 'Good', apps: [] })))
    )

    expect(await checkFeed('https://good.example/source.json', { lookup })).toEqual({ ok: true })
  })

  it('fails a feed that does not fetch, and says which refusal it was', async () => {
    const check = await checkFeed('https://internal.example/source.json', { lookup: async () => ['10.0.0.1'] })

    expect(check.ok).toBe(false)
    expect(check.message).toContain('refused-address')
  })

  // 35 of the 287 seeded URLs serve an HTML error page with status 200 (milestone 2's corpus findings). Reporting
  // those as fetched-successfully would make the lint useless on exactly the sources most likely to be broken.
  it('fails a source that returns HTML with a 200, which is how a dead source usually looks', async () => {
    server.use(
      http.get('https://parked.example/source.json', () => HttpResponse.html('<!doctype html><title>Parked</title>'))
    )

    const check = await checkFeed('https://parked.example/source.json', { lookup })

    expect(check.ok).toBe(false)
    expect(check.message).toContain('html')
  })

  it('fails a body that is not a feed at all', async () => {
    server.use(http.get('https://odd.example/source.json', () => HttpResponse.text('{"unrelated":true}')))

    const check = await checkFeed('https://odd.example/source.json', { lookup })

    expect(check.ok).toBe(false)
  })
})
