import { describe, expect, it } from 'vitest'
import { validate } from '../../src/commands/validate.ts'
import { EXIT, UsageError } from '../../src/io.ts'
import { createFakeIo } from '../../src/test-support/fake-io.ts'

const feed = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    name: 'Example',
    apps: [
      {
        bundleIdentifier: 'com.example.app',
        name: 'Example',
        subtitle: 'A thing',
        category: 'utilities',
        screenshots: [{ imageURL: 'https://example.com/1.png' }],
        appPermissions: { entitlements: [], privacy: {} },
        versions: [
          {
            version: '1.0.0',
            date: '2026-09-02T00:00:00.000Z',
            downloadURL: 'https://example.com/a.ipa',
            size: 1024,
            minOSVersion: '17.4',
            localizedDescription: 'Notes'
          }
        ]
      }
    ],
    ...over
  })

const respondWith =
  (body: string, status = 200): typeof globalThis.fetch =>
  async () =>
    new Response(body, { status })

describe('altshelf validate', () => {
  it('needs a target', async () => {
    await expect(validate.run([], createFakeIo())).rejects.toBeInstanceOf(UsageError)
  })

  it('reads a local file relative to the working directory', async () => {
    const io = createFakeIo({ files: { '/repo/source.json': feed() } })
    expect(await validate.run(['source.json'], io)).toBe(EXIT.ok)
    expect(io.out()).toContain('0 errors, 0 warnings')
  })

  it('fetches a URL through Io, never the global fetch', async () => {
    const io = createFakeIo({ fetch: respondWith(feed()) })
    expect(await validate.run(['https://example.com/feed.json'], io)).toBe(EXIT.ok)
  })

  it('exits 1 and says why when the body is not a feed', async () => {
    const io = createFakeIo({ files: { '/repo/x.json': '<html></html>' } })
    expect(await validate.run(['x.json'], io)).toBe(EXIT.failed)
    expect(io.err()).toContain('is not a feed: html')
  })

  it('exits 1 when the feed has errors', async () => {
    const broken = feed({ apps: [{ bundleIdentifier: 'com.example.app', name: 'E', category: 'utilities' }] })
    const io = createFakeIo({ files: { '/repo/source.json': broken } })
    expect(await validate.run(['source.json'], io)).toBe(EXIT.failed)
    expect(io.out()).toContain('E11')
  })

  it('reports what the parser repaired, with counts', async () => {
    const legacy = feed({
      apps: [
        {
          bundleIdentifier: 'com.example.app',
          name: 'E',
          version: '1.0',
          versionDate: '2026-09-02',
          downloadURL: 'https://example.com/a.ipa',
          size: 1
        }
      ]
    })
    const io = createFakeIo({ files: { '/repo/source.json': legacy } })
    await validate.run(['source.json'], io)
    expect(io.out()).toContain('legacy-version')
    expect(io.out()).toMatch(/x\d+/)
  })

  it('stays quiet about repairs when asked', async () => {
    const io = createFakeIo({ files: { '/repo/source.json': feed() } })
    await validate.run(['source.json', '--quiet'], io)
    expect(io.out()).not.toContain('the parser repaired')
  })

  it('fails on a non-200 rather than parsing an error page', async () => {
    const io = createFakeIo({ fetch: respondWith('nope', 404) })
    await expect(validate.run(['https://example.com/feed.json'], io)).rejects.toThrow(/404/)
  })
})
