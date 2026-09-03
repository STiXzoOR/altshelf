import { describe, expect, it } from 'vitest'
import { checkLinks, collectUrls } from '../../src/commands/check-links.ts'
import { status } from '../../src/commands/status.ts'
import { sync } from '../../src/commands/sync.ts'
import { EXIT } from '../../src/io.ts'
import { createFakeIo } from '../../src/test-support/fake-io.ts'

const ipaVersion = { version: '1.0.0', date: '2026-09-02', downloadURL: 'https://e.com/a.ipa', size: 1 }

const files = (app: Record<string, unknown> = {}) => ({
  '/repo/source.meta.json': JSON.stringify({ name: 'Example', iconURL: 'https://e.com/icon.png' }),
  '/repo/apps/com.example.one.json': JSON.stringify({
    bundleIdentifier: 'com.example.one',
    name: 'One',
    versions: [ipaVersion],
    ...app
  })
})

const release = (tag: string) =>
  JSON.stringify([
    {
      tag_name: tag,
      published_at: '2026-09-02T00:00:00Z',
      html_url: 'https://github.com/o/r',
      body: 'notes',
      assets: [{ name: 'App.ipa', size: 42, browser_download_url: 'https://e.com/App.ipa' }]
    }
  ])

const serving =
  (body: string, status = 200): typeof globalThis.fetch =>
  async () =>
    new Response(body, { status })

describe('collectUrls', () => {
  it('finds every URL-bearing key with a pointer to it', () => {
    const found = collectUrls({
      iconURL: 'https://e.com/i.png',
      apps: [{ versions: [{ downloadURL: 'https://e.com/a.ipa' }] }]
    })
    expect(found).toEqual([
      { url: 'https://e.com/i.png', path: '/iconURL' },
      { url: 'https://e.com/a.ipa', path: '/apps/0/versions/0/downloadURL' }
    ])
  })

  it('descends into assetURLs, which is a map rather than a key', () => {
    expect(collectUrls({ assetURLs: { 'a.adp': 'https://e.com/a.adp' } })).toEqual([
      { url: 'https://e.com/a.adp', path: '/assetURLs/a.adp' }
    ])
  })

  it('ignores a string that is not under a URL key', () => {
    expect(collectUrls({ name: 'https://not-a-url-key.example' })).toEqual([])
  })
})

describe('altshelf check-links', () => {
  it('probes every distinct URL and passes when they all answer', async () => {
    const io = createFakeIo({
      files: files(),
      fetch: async () => new Response(null, { status: 200 })
    })
    expect(await checkLinks.run([], io)).toBe(EXIT.ok)
    expect(io.out()).toContain('probed')
  })

  it('fails and lists the broken ones', async () => {
    const io = createFakeIo({
      files: files(),
      fetch: async () => new Response(null, { status: 404 })
    })
    expect(await checkLinks.run([], io)).toBe(EXIT.failed)
    expect(io.out()).toContain('404')
  })

  it('writes the record when asked', async () => {
    const io = createFakeIo({
      files: files(),
      fetch: async () => new Response(null, { status: 200 })
    })
    await checkLinks.run(['--write'], io)
    expect(io.files.has('/repo/state/link-check.json')).toBe(true)
  })
})

describe('altshelf status', () => {
  it('reports an app with no upstream as unknown rather than guessing', async () => {
    const io = createFakeIo({ files: files() })
    expect(await status.run([], io)).toBe(EXIT.ok)
    expect(io.out()).toContain('unknown')
  })

  it('says an app is current when its upstream tag matches', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving(release('v1.0.0')) })
    await status.run([], io)
    expect(io.out()).toContain('current')
  })

  it('says an app is behind when the upstream moved', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving(release('v2.0.0')) })
    await status.run([], io)
    expect(io.out()).toContain('behind')
  })

  // One unreachable upstream must not hide the state of every other app.
  it('records a failing upstream as an error and keeps going', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving('nope', 500) })
    expect(await status.run([], io)).toBe(EXIT.failed)
    expect(io.out()).toContain('error')
  })
})

describe('altshelf sync', () => {
  it('adds a newer upstream version to the front of the list', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving(release('v2.0.0')) })
    expect(await sync.run([], io)).toBe(EXIT.ok)
    const written = JSON.parse(io.files.get('/repo/apps/com.example.one.json')!)
    expect(written.versions[0]).toMatchObject({ version: '2.0.0', downloadURL: 'https://e.com/App.ipa', size: 42 })
    expect(written.versions).toHaveLength(2)
  })

  // A sync that rewrote files on every run would make the git history useless for seeing when an app changed.
  it('writes nothing when the upstream version is already present', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving(release('v1.0.0')) })
    const before = io.files.get('/repo/apps/com.example.one.json')
    await sync.run([], io)
    expect(io.files.get('/repo/apps/com.example.one.json')).toBe(before)
    expect(io.out()).toContain('up to date')
  })

  it('writes nothing at all on a dry run', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving(release('v2.0.0')) })
    const before = io.files.get('/repo/apps/com.example.one.json')
    await sync.run(['--dry-run'], io)
    expect(io.files.get('/repo/apps/com.example.one.json')).toBe(before)
    expect(io.out()).toContain('dry run')
  })

  it('keeps a record of what it added', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving(release('v2.0.0')) })
    await sync.run([], io)
    expect(JSON.parse(io.files.get('/repo/state/sync.json')!)[0].added).toHaveLength(1)
  })

  it('reports a failing upstream and exits 1, without stopping the run', async () => {
    const io = createFakeIo({ files: files({ upstream: { github: 'o/r' } }), fetch: serving('nope', 500) })
    expect(await sync.run([], io)).toBe(EXIT.failed)
    expect(io.err()).toContain('com.example.one')
  })
})
