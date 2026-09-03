import { describe, expect, it } from 'vitest'
import { app } from '../../src/commands/app.ts'
import { build } from '../../src/commands/build.ts'
import { news } from '../../src/commands/news.ts'
import { EXIT, UsageError } from '../../src/io.ts'
import { createFakeIo } from '../../src/test-support/fake-io.ts'

const ipaVersion = { version: '1.0.0', date: '2026-09-02', downloadURL: 'https://e.com/a.ipa', size: 1 }

const files = (over: Record<string, string> = {}) => ({
  '/repo/source.meta.json': JSON.stringify({ name: 'Example', identifier: 'com.example' }),
  '/repo/apps/com.example.one.json': JSON.stringify({
    bundleIdentifier: 'com.example.one',
    name: 'One',
    versions: [ipaVersion]
  }),
  ...over
})

describe('altshelf build', () => {
  it('writes both feeds and reports the app counts', async () => {
    const io = createFakeIo({ files: files() })
    expect(await build.run([], io)).toBe(EXIT.ok)
    expect(io.files.has('/repo/dist/source.json')).toBe(true)
    expect(io.files.has('/repo/dist/source.pal.json')).toBe(true)
    expect(io.out()).toContain('dist/source.json  1 app')
    expect(io.out()).toContain('dist/source.pal.json  0 apps')
  })

  it('writes JSON a person can read and a diff can show', async () => {
    const io = createFakeIo({ files: files() })
    await build.run([], io)
    const written = io.text('/repo/dist/source.json')
    expect(written.endsWith('\n')).toBe(true)
    expect(written).toContain('\n  "apps": [')
  })

  it('fails with a readable message when the tree is not there', async () => {
    const io = createFakeIo({ files: {} })
    expect(await build.run([], io)).toBe(EXIT.failed)
    expect(io.err()).toContain('source.meta.json')
  })

  it('says nothing when asked to be quiet, but still writes', async () => {
    const io = createFakeIo({ files: files() })
    await build.run(['--quiet'], io)
    expect(io.out()).toBe('')
    expect(io.files.has('/repo/dist/source.json')).toBe(true)
  })
})

describe('altshelf app', () => {
  it('needs a subcommand', async () => {
    await expect(app.run([], createFakeIo({ files: files() }))).rejects.toBeInstanceOf(UsageError)
  })

  it('lists what is in the tree', async () => {
    const io = createFakeIo({ files: files() })
    expect(await app.run(['list'], io)).toBe(EXIT.ok)
    expect(io.out()).toContain('com.example.one')
    expect(io.out()).toContain('One')
  })

  it('shows one app', async () => {
    const io = createFakeIo({ files: files() })
    await app.run(['show', 'com.example.one'], io)
    expect(JSON.parse(io.out())).toMatchObject({ bundleIdentifier: 'com.example.one' })
  })

  it('fails on an app that is not there', async () => {
    const io = createFakeIo({ files: files() })
    expect(await app.run(['show', 'com.nope'], io)).toBe(EXIT.failed)
    expect(io.err()).toContain('no app com.nope')
  })

  it('removes the file', async () => {
    const io = createFakeIo({ files: files() })
    expect(await app.run(['remove', 'com.example.one'], io)).toBe(EXIT.ok)
    expect(io.files.has('/repo/apps/com.example.one.json')).toBe(false)
  })

  // A removed app left in featuredApps is a dead reference in the client.
  it('unfeatures the app it removed', async () => {
    const io = createFakeIo({
      files: files({
        '/repo/source.meta.json': JSON.stringify({ name: 'E', featuredApps: ['com.example.one', 'com.other'] })
      })
    })
    await app.run(['remove', 'com.example.one'], io)
    expect(JSON.parse(io.text('/repo/source.meta.json')).featuredApps).toEqual(['com.other'])
    expect(io.out()).toContain('unfeatured')
  })

  // Deleting someone's news item because it mentions a removed app is not this command's decision to make.
  it('reports news that still references the app rather than rewriting it', async () => {
    const io = createFakeIo({
      files: files({
        '/repo/news/n1.json': JSON.stringify({ identifier: 'n1', title: 'Hi', appID: 'com.example.one' })
      })
    })
    await app.run(['remove', 'com.example.one'], io)
    expect(io.out()).toContain('news/n1.json still references')
    expect(io.files.has('/repo/news/n1.json')).toBe(true)
  })
})

describe('altshelf news', () => {
  it('lists what is there', async () => {
    const io = createFakeIo({
      files: files({ '/repo/news/n1.json': JSON.stringify({ identifier: 'n1', title: 'Hello', date: '2026-09-01' }) })
    })
    await news.run(['list'], io)
    expect(io.out()).toContain('Hello')
  })

  it('adds an item, dating it from the injected clock', async () => {
    const io = createFakeIo({ files: files(), now: new Date('2026-09-02T12:00:00.000Z') })
    expect(await news.run(['add', '--title', 'A New Thing'], io)).toBe(EXIT.ok)
    const written = JSON.parse(io.text('/repo/news/2026-09-02-a-new-thing.json'))
    expect(written).toMatchObject({ identifier: '2026-09-02-a-new-thing', title: 'A New Thing' })
    expect(written.date).toBe('2026-09-02T12:00:00Z')
  })

  it('needs a title', async () => {
    await expect(news.run(['add'], createFakeIo({ files: files() }))).rejects.toBeInstanceOf(UsageError)
  })

  it('refuses to overwrite an item that already exists', async () => {
    const io = createFakeIo({
      files: files({ '/repo/news/2026-09-02-hi.json': JSON.stringify({ identifier: '2026-09-02-hi', title: 'Hi' }) }),
      now: new Date('2026-09-02T00:00:00.000Z')
    })
    expect(await news.run(['add', '--title', 'Hi'], io)).toBe(EXIT.failed)
    expect(io.err()).toContain('already exists')
  })

  it('refuses to point at an app that is not in the tree', async () => {
    const io = createFakeIo({ files: files() })
    expect(await news.run(['add', '--title', 'Hi', '--app', 'com.nope'], io)).toBe(EXIT.failed)
    expect(io.err()).toContain('no app com.nope')
  })

  it('carries the optional fields through', async () => {
    const io = createFakeIo({ files: files(), now: new Date('2026-09-02T00:00:00.000Z') })
    await news.run(['add', '--title', 'Hi', '--caption', 'A caption', '--app', 'com.example.one'], io)
    expect(JSON.parse(io.text('/repo/news/2026-09-02-hi.json'))).toMatchObject({
      caption: 'A caption',
      appID: 'com.example.one'
    })
  })
})

describe('altshelf build publishes the assets too', () => {
  const png = (width: number, height: number) => {
    const bytes = new Uint8Array(24)
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
    const view = new DataView(bytes.buffer)
    view.setUint32(16, width, false)
    view.setUint32(20, height, false)
    return bytes
  }

  const withAssets = (): Record<string, string | Uint8Array> => ({
    '/repo/source.meta.json': JSON.stringify({ name: 'E', baseURL: 'https://e.com/feeds/' }),
    '/repo/apps/com.example.one.json': JSON.stringify({
      bundleIdentifier: 'com.example.one',
      name: 'One',
      screenshots: [{ imageURL: 'assets/one.png' }],
      versions: [ipaVersion]
    }),
    '/repo/assets/one.png': png(1290, 2796),
    '/repo/public/robots.txt': 'User-agent: *'
  })

  // A feed whose URLs resolve against baseURL is only correct if the files are published there too.
  it('copies assets and public into dist', async () => {
    const io = createFakeIo({ files: withAssets() })
    await build.run([], io)
    expect(io.files.has('/repo/dist/assets/one.png')).toBe(true)
    expect(io.files.has('/repo/dist/public/robots.txt')).toBe(true)
    expect(io.out()).toContain('2 assets')
  })

  // The validator requires width and height on iPad screenshots, and a measured PNG beats a typed one.
  it('fills a screenshot size from the local file', async () => {
    const io = createFakeIo({ files: withAssets() })
    await build.run([], io)
    const built = JSON.parse(io.text('/repo/dist/source.json'))
    expect(built.apps[0].screenshots[0]).toMatchObject({ width: 1290, height: 2796 })
  })

  it('leaves a screenshot that already declares its size alone', async () => {
    const files = withAssets()
    files['/repo/apps/com.example.one.json'] = JSON.stringify({
      bundleIdentifier: 'com.example.one',
      name: 'One',
      screenshots: [{ imageURL: 'assets/one.png', width: 1, height: 2 }],
      versions: [ipaVersion]
    })
    const io = createFakeIo({ files })
    await build.run([], io)
    const built = JSON.parse(io.text('/repo/dist/source.json'))
    expect(built.apps[0].screenshots[0]).toMatchObject({ width: 1, height: 2 })
  })

  it('does not try to measure somebody else server', async () => {
    const files = withAssets()
    files['/repo/apps/com.example.one.json'] = JSON.stringify({
      bundleIdentifier: 'com.example.one',
      name: 'One',
      screenshots: [{ imageURL: 'https://cdn.example/elsewhere.png' }],
      versions: [ipaVersion]
    })
    const io = createFakeIo({ files })
    await build.run([], io)
    const built = JSON.parse(io.text('/repo/dist/source.json'))
    expect(built.apps[0].screenshots[0]).not.toHaveProperty('width')
  })
})
