import { describe, expect, it } from 'vitest'
import { fetchBytes, fetchJson, HttpError, loadBytes, MAX_BYTES, probe, userAgent } from '../src/http.ts'
import { createFakeIo } from '../src/test-support/fake-io.ts'

const respond =
  (body: string, init: ResponseInit = {}): typeof globalThis.fetch =>
  async () =>
    new Response(body, { status: 200, ...init })

describe('fetchBytes', () => {
  it('returns the body', async () => {
    const io = createFakeIo({ fetch: respond('hello') })
    expect(new TextDecoder().decode((await fetchBytes(io, 'https://e.com/x')).bytes)).toBe('hello')
  })

  // An accidental http:// in a feed is a downgrade a maintainer did not intend.
  it('refuses a non-https URL', async () => {
    await expect(fetchBytes(createFakeIo(), 'http://e.com/x')).rejects.toThrow(/non-https/)
  })

  it('allows http only when asked, for a local server', async () => {
    const io = createFakeIo({ fetch: respond('ok') })
    await expect(fetchBytes(io, 'http://localhost:4173/x', { insecure: true })).resolves.toBeDefined()
  })

  it('refuses something that is not a URL', async () => {
    await expect(fetchBytes(createFakeIo(), 'not a url')).rejects.toThrow(/not a URL/)
  })

  it('throws HttpError with the status on a non-200', async () => {
    const io = createFakeIo({ fetch: respond('nope', { status: 404 }) })
    await expect(fetchBytes(io, 'https://e.com/x')).rejects.toBeInstanceOf(HttpError)
  })

  it('refuses a body over the cap rather than holding it', async () => {
    const io = createFakeIo({ fetch: respond('x'.repeat(MAX_BYTES + 1)) })
    await expect(fetchBytes(io, 'https://e.com/x')).rejects.toThrow(/cap/)
  })

  it('reports the last-modified header when the server sends one', async () => {
    const io = createFakeIo({ fetch: respond('x', { headers: { 'last-modified': 'Wed, 02 Sep 2026 00:00:00 GMT' } }) })
    expect((await fetchBytes(io, 'https://e.com/x')).lastModified).toContain('2026')
  })
})

describe('fetchJson', () => {
  it('parses the body', async () => {
    const io = createFakeIo({ fetch: respond('{"a":1}') })
    expect(await fetchJson(io, 'https://e.com/x')).toEqual({ a: 1 })
  })
})

describe('loadBytes', () => {
  it('reads a local path relative to the working directory', async () => {
    const io = createFakeIo({ files: { '/repo/a.txt': 'local' } })
    expect(new TextDecoder().decode((await loadBytes(io, 'a.txt')).bytes)).toBe('local')
  })

  it('reports the URL it fetched, and nothing for a file', async () => {
    const io = createFakeIo({ files: { '/repo/a.txt': 'x' }, fetch: respond('y') })
    expect((await loadBytes(io, 'https://e.com/a')).url).toBe('https://e.com/a')
    expect((await loadBytes(io, 'a.txt')).url).toBeUndefined()
  })
})

describe('probe', () => {
  it('returns the HEAD status', async () => {
    const io = createFakeIo({ fetch: async () => new Response(null, { status: 200 }) })
    expect(await probe(io, 'https://e.com/x')).toBe(200)
  })

  // Plenty of asset hosts answer 405 to HEAD; treating that as broken would report every one of them dead.
  it('falls back to a ranged GET when HEAD is not allowed', async () => {
    const io = createFakeIo({
      fetch: async (_url: unknown, init?: RequestInit) =>
        new Response(null, { status: init?.method === 'HEAD' ? 405 : 206 })
    })
    expect(await probe(io, 'https://e.com/x')).toBe(206)
  })
})

describe('userAgent', () => {
  it('is the fixed identity spec section 12 requires', () => {
    expect(userAgent('1.2.3')).toBe('AltShelf/1.2.3 (+https://altshelf.app)')
  })
})
