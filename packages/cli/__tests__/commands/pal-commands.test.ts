import { describe, expect, it } from 'vitest'
import { adp } from '../../src/commands/adp.ts'
import { federate } from '../../src/commands/federate.ts'
import { release, releaseBase } from '../../src/commands/release.ts'
import { respond, serve, serveMap } from '../../src/commands/serve.ts'
import { EXIT, UsageError } from '../../src/io.ts'
import { createFakeIo } from '../../src/test-support/fake-io.ts'

const manifest = {
  bundleId: 'com.example.one',
  shortVersionString: '2.0.0',
  bundleVersion: 9,
  minimumSystemVersions: { ios: '17.4' },
  variants: [{ publicId: 'v1', assetPath: 'App.aar', variantDetails: { compressedSize: 1000 } }],
  deltas: []
}

const files = {
  '/repo/source.meta.json': JSON.stringify({ name: 'Example', baseURL: 'https://e.com/feeds/' }),
  '/repo/apps/com.example.one.json': JSON.stringify({
    bundleIdentifier: 'com.example.one',
    name: 'One',
    versions: [{ version: '1.0.0', date: '2026-09-02', downloadURL: 'https://e.com/a.ipa', size: 1 }]
  })
}

const serving =
  (payload: unknown, status = 200): typeof globalThis.fetch =>
  async () =>
    new Response(typeof payload === 'string' ? payload : JSON.stringify(payload), { status })

describe('altshelf adp', () => {
  it('needs a subcommand it knows', async () => {
    await expect(adp.run(['nope'], createFakeIo())).rejects.toBeInstanceOf(UsageError)
  })

  it('inspects a manifest', async () => {
    const io = createFakeIo({ fetch: serving(manifest) })
    expect(await adp.run(['inspect', 'https://e.com/app/'], io)).toBe(EXIT.ok)
    expect(io.out()).toContain('com.example.one')
    expect(io.out()).toContain('2.0.0 (9)')
  })

  // A workflow polls status; "still processing" is not a failure to stop on.
  it('reports a status that is not ready without failing', async () => {
    const io = createFakeIo({ fetch: serving({ status: 'processing' }) })
    expect(await adp.run(['status', 'abc'], io)).toBe(EXIT.ok)
    expect(io.out()).toBe('processing\n')
  })

  it('prints the download URL once it is ready', async () => {
    const io = createFakeIo({ fetch: serving({ downloadURL: 'https://e.com/ready/' }) })
    await adp.run(['status', 'abc'], io)
    expect(io.out()).toBe('https://e.com/ready/\n')
  })

  it('registers a developer and keeps the token on stdout, the advice on stderr', async () => {
    const io = createFakeIo({ fetch: serving({ token: 'tok', expiration: '2027-01-01' }) })
    await adp.run(['register', '--developer', 'D1', '--email', 'a@b.c'], io)
    expect(io.out()).toBe('tok\n')
    expect(io.err()).toContain('App Store Connect')
  })

  it('needs both fields to register', async () => {
    await expect(adp.run(['register', '--developer', 'D1'], createFakeIo())).rejects.toBeInstanceOf(UsageError)
  })

  it('reports an API error with its status', async () => {
    const io = createFakeIo({ fetch: serving({ error: 'nope' }, 400) })
    await expect(adp.run(['process', 'abc'], io)).rejects.toThrow(/HTTP 400: nope/)
  })

  it('honours an overridden API base from the environment', async () => {
    let asked = ''
    const io = createFakeIo({
      env: { ALTSTORE_API_BASE: 'https://staging.example/' },
      fetch: async (url: unknown) => {
        asked = String(url)
        return new Response('{}', { status: 200 })
      }
    })
    await adp.run(['process', 'abc'], io)
    expect(asked).toBe('https://staging.example/adps')
  })
})

describe('altshelf federate', () => {
  it('derives the source URL from baseURL', async () => {
    let body = ''
    const io = createFakeIo({
      files,
      fetch: async (_url: unknown, init?: RequestInit) => {
        body = String(init?.body)
        return new Response('{}', { status: 200 })
      }
    })
    expect(await federate.run([], io)).toBe(EXIT.ok)
    expect(JSON.parse(body).source).toBe('https://e.com/feeds/source.pal.json')
  })

  it('takes an explicit URL over the tree', async () => {
    const io = createFakeIo({ files, fetch: serving({}) })
    await federate.run(['https://other.test/source.pal.json'], io)
    expect(io.out()).toContain('https://other.test/source.pal.json')
  })

  it('explains itself when there is neither', async () => {
    const io = createFakeIo({ files: { '/repo/source.meta.json': '{"name":"E"}' } })
    await expect(federate.run([], io)).rejects.toBeInstanceOf(UsageError)
  })
})

describe('altshelf release', () => {
  const args = ['--app', 'com.example.one', '--repo', 'o/r', '--tag', 'v2', '--manifest', 'https://e.com/app/']

  it('needs every flag', async () => {
    await expect(release.run(['--app', 'x'], createFakeIo({ files }))).rejects.toBeInstanceOf(UsageError)
  })

  it('adds the version and points its assets at the release', async () => {
    const io = createFakeIo({ files, fetch: serving(manifest), exec: async () => ({ stdout: '', stderr: '' }) })
    expect(await release.run(args, io)).toBe(EXIT.ok)
    const written = JSON.parse(io.files.get('/repo/apps/com.example.one.json')!)
    expect(written.versions[0]).toMatchObject({ version: '2.0.0', buildVersion: '9' })
    expect(written.versions[0].assetURLs.manifest).toBe(`${releaseBase('o/r', 'v2')}/manifest.json`)
  })

  // The release has to exist before anything can be uploaded into it.
  it('creates the release when gh says it is not there', async () => {
    const io = createFakeIo({
      files,
      fetch: serving(manifest),
      exec: async (_command, callArgs) => {
        if (callArgs[1] === 'view') {
          throw new Error('release not found')
        }
        return { stdout: '', stderr: '' }
      }
    })
    await release.run(args, io)
    expect(io.execs.some((call) => call.args[1] === 'create')).toBe(true)
    expect(io.out()).toContain('created release v2')
  })

  it('does not create one that already exists', async () => {
    const io = createFakeIo({ files, fetch: serving(manifest), exec: async () => ({ stdout: '', stderr: '' }) })
    await release.run(args, io)
    expect(io.execs.some((call) => call.args[1] === 'create')).toBe(false)
  })

  it('fails on an app that is not in the tree', async () => {
    const io = createFakeIo({ files, fetch: serving(manifest) })
    expect(
      await release.run(['--app', 'com.nope', '--repo', 'o/r', '--tag', 'v2', '--manifest', 'https://e.com/a/'], io)
    ).toBe(EXIT.failed)
  })

  it('refuses to add a version that is already there without --force', async () => {
    const existing = {
      ...files,
      '/repo/apps/com.example.one.json': JSON.stringify({
        bundleIdentifier: 'com.example.one',
        name: 'One',
        versions: [
          { version: '2.0.0', buildVersion: '9', date: '2026-09-02', downloadURL: 'https://e.com/app/', size: 1 }
        ]
      })
    }
    const io = createFakeIo({
      files: existing,
      fetch: serving(manifest),
      exec: async () => ({ stdout: '', stderr: '' })
    })
    expect(await release.run(args, io)).toBe(EXIT.failed)
    expect(io.err()).toContain('already exists')
  })
})

describe('altshelf serve', () => {
  it('reports both feeds and the port', async () => {
    const io = createFakeIo({ files })
    expect(await serve.run([], io)).toBe(EXIT.ok)
    expect(io.out()).toContain('http://localhost:4173/source.json')
    expect(io.out()).toContain('port 4173')
  })

  it('takes a port', async () => {
    const io = createFakeIo({ files })
    await serve.run(['--port', '8080'], io)
    expect(io.out()).toContain('port 8080')
  })

  it.each(['nope', '0', '70000'])('refuses the port %s', async (port) => {
    const io = createFakeIo({ files })
    expect(await serve.run(['--port', port], io)).toBe(EXIT.usage)
  })

  it('serves the classic feed at the root, so adding the bare host works', async () => {
    const map = serveMap({ meta: { name: 'E' }, apps: [], news: [] })
    expect(respond(map, '/').status).toBe(200)
    expect(respond(map, '/source.pal.json').status).toBe(200)
    expect(respond(map, '/nope').status).toBe(404)
  })
})
