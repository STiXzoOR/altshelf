import { describe, expect, it } from 'vitest'
import { versionKind } from '@altshelf/core/kinds'
import { parseFeed } from '@altshelf/core/parse'
import { validateSource } from '@altshelf/core/validate'
import {
  buildOutput,
  ContentError,
  loadTree,
  orderKeys,
  prependVersion,
  resolveUrls,
  type Tree
} from '../src/content.ts'
import { createFakeIo } from '../src/test-support/fake-io.ts'

const ipa = { version: '1.0.0', date: '2026-09-02', downloadURL: 'https://e.com/a.ipa', size: 1 }
const pal = { version: '2.0.0', date: '2026-09-02', downloadURL: 'https://e.com/a/manifest.json', size: 2 }

const tree = (over: Partial<Tree> = {}): Tree => ({
  meta: { name: 'Example', identifier: 'com.example' },
  apps: [],
  news: [],
  ...over
})

const appEntry = (name: string, data: Record<string, unknown>) => ({ file: `apps/${name}.json`, name, data })

describe('loadTree', () => {
  it('reads the meta, the apps and the news', async () => {
    const io = createFakeIo({
      files: {
        '/repo/source.meta.json': '{"name":"Example"}',
        '/repo/apps/com.example.app.json': '{"bundleIdentifier":"com.example.app","name":"E"}',
        '/repo/news/n1.json': '{"identifier":"n1","title":"Hi"}'
      }
    })
    const loaded = await loadTree(io)
    expect(loaded.meta['name']).toBe('Example')
    expect(loaded.apps.map((entry) => entry.name)).toEqual(['com.example.app'])
    expect(loaded.news.map((entry) => entry.name)).toEqual(['n1'])
  })

  it('says which file is unreadable rather than failing anonymously', async () => {
    const io = createFakeIo({ files: {} })
    await expect(loadTree(io)).rejects.toBeInstanceOf(ContentError)
  })

  it('names the file when its JSON is broken', async () => {
    const io = createFakeIo({ files: { '/repo/source.meta.json': '{ not json' } })
    await expect(loadTree(io)).rejects.toThrow(/invalid JSON in source.meta.json/)
  })

  it('treats a missing apps directory as no apps, not as an error', async () => {
    const io = createFakeIo({ files: { '/repo/source.meta.json': '{"name":"E"}' } })
    expect((await loadTree(io)).apps).toEqual([])
  })
})

describe('keys that every object has a name for', () => {
  const read = (): Record<string, unknown> => JSON.parse('{"__proto__":{"a":1},"constructor":"x","name":"y"}')

  it('are kept when the keys are put in order', () => {
    expect(Object.keys(orderKeys(read(), ['name']))).toEqual(['name', '__proto__', 'constructor'])
    expect(Object.keys(orderKeys({ name: 'y' }, ['constructor', 'name']))).toEqual(['name'])
  })

  it('are kept when the addresses are resolved', () => {
    expect(resolveUrls(read(), 'https://a.example')).toEqual(read())
    expect(Object.keys(resolveUrls(read(), 'https://a.example') as object)).toEqual(Object.keys(read()))
  })
})

describe('orderKeys', () => {
  // A deterministic file means a diff shows the change and nothing else.
  it('puts known keys in order and the rest alphabetically', () => {
    expect(Object.keys(orderKeys({ zeta: 1, name: 2, alpha: 3 }, ['name']))).toEqual(['name', 'alpha', 'zeta'])
  })

  it('leaves out a known key that is not present', () => {
    expect(Object.keys(orderKeys({ b: 1 }, ['a', 'b']))).toEqual(['b'])
  })
})

describe('buildOutput', () => {
  const apps = [
    appEntry('com.example.one', { bundleIdentifier: 'com.example.one', name: 'One', versions: [ipa] }),
    appEntry('com.example.two', { bundleIdentifier: 'com.example.two', name: 'Two', versions: [pal] })
  ]

  // A Classic client cannot install an ADP and a PAL client cannot install an IPA. An app with no version of the
  // right kind must be absent, not present and unusable.
  it('gives each feed only the apps with a version of its kind', () => {
    const classic = buildOutput(tree({ apps }), 'classic')
    const palFeed = buildOutput(tree({ apps }), 'pal')
    expect((classic['apps'] as { bundleIdentifier: string }[]).map((a) => a.bundleIdentifier)).toEqual([
      'com.example.one'
    ])
    expect((palFeed['apps'] as { bundleIdentifier: string }[]).map((a) => a.bundleIdentifier)).toEqual([
      'com.example.two'
    ])
  })

  describe('a PAL version whose link is the bare folder of its packet', () => {
    const folder = { ...pal, version: '3.0.0', downloadURL: 'https://e.com/b/3_0' }
    const built = (over: Record<string, unknown>) =>
      buildOutput(
        tree({
          apps: [...apps, appEntry('three', { bundleIdentifier: 'three', name: 'Three', versions: [folder], ...over })]
        }),
        'pal'
      )['apps'] as { name: string; versions: unknown[] }[]

    it('is kept when its app has a marketplaceID, and gains no kind the file did not say', () => {
      const [three, ...others] = built({ marketplaceID: '42' })
      expect(three?.versions).toEqual([folder])
      expect(others.map((app) => app.name)).toEqual(['Two'])
    })

    it('is left out when it has none', () => {
      expect(built({}).map((app) => app.name)).toEqual(['Two'])
    })
  })

  // A kind that the file says and the link does not is all that a reader of the feed has to go by.
  it.each([
    ['classic', 'ipa'],
    ['pal', 'pal']
  ] as const)('is read back from the %s feed with the kinds the tree says', (output, kind) => {
    const opaque = { ...ipa, version: '3.0.0', downloadURL: 'https://e.com/get.php?id=1', kind }
    const plain = { ...(kind === 'ipa' ? ipa : pal), kind }
    const data = { bundleIdentifier: 'three', name: 'Three', marketplaceID: '42', versions: [opaque, plain] }
    const feed = buildOutput(tree({ apps: [appEntry('three', data)] }), output)
    const parsed = parseFeed(JSON.stringify(feed), { url: 'https://e.com/source.json' })

    expect(parsed.apps[0]?.versions.map(versionKind)).toEqual([kind, kind])
    expect(validateSource(parsed.source, parsed.apps).map((found) => found.code)).not.toContain('E14')
    // The plain one's link says it already.
    expect((feed['apps'] as { versions: unknown[] }[])[0]?.versions[1]).not.toHaveProperty('kind')
  })

  it('sorts apps by name, case-insensitively', () => {
    const unsorted = [
      appEntry('b', { bundleIdentifier: 'b', name: 'zebra', versions: [ipa] }),
      appEntry('a', { bundleIdentifier: 'a', name: 'Apple', versions: [ipa] })
    ]
    expect((buildOutput(tree({ apps: unsorted }), 'classic')['apps'] as { name: string }[]).map((a) => a.name)).toEqual(
      ['Apple', 'zebra']
    )
  })

  it('drops a featured app that did not make it into this feed', () => {
    const built = buildOutput(
      tree({ apps, meta: { name: 'E', featuredApps: ['com.example.one', 'com.example.two'] } }),
      'classic'
    )
    expect(built['featuredApps']).toEqual(['com.example.one'])
  })

  it('drops a news item about an app that did not make it into this feed', () => {
    const news = [
      { file: 'news/a.json', name: 'a', data: { identifier: 'a', title: 'A', appID: 'com.example.two' } },
      { file: 'news/b.json', name: 'b', data: { identifier: 'b', title: 'B' } }
    ]
    const built = buildOutput(tree({ apps, news }), 'classic')
    expect((built['news'] as { identifier: string }[]).map((n) => n.identifier)).toEqual(['b'])
  })

  it('strips the authoring-only keys', () => {
    const authored = [
      appEntry('a', {
        bundleIdentifier: 'a',
        name: 'A',
        $schema: 'x',
        upstream: {},
        versions: [{ ...ipa, kind: 'ipa' }]
      })
    ]
    const built = buildOutput(
      tree({ apps: authored, meta: { name: 'E', $schema: 'x', baseURL: 'https://e.com/', overrides: {} } }),
      'classic'
    )
    expect(built).not.toHaveProperty('$schema')
    expect(built).not.toHaveProperty('baseURL')
    const app = (built['apps'] as Record<string, unknown>[])[0]!
    expect(app).not.toHaveProperty('upstream')
    expect((app['versions'] as Record<string, unknown>[])[0]).not.toHaveProperty('kind')
  })

  it('applies a per-output override', () => {
    const meta = { name: 'Example', overrides: { pal: { name: 'Example PAL' } } }
    expect(buildOutput(tree({ meta }), 'pal')['name']).toBe('Example PAL')
    expect(buildOutput(tree({ meta }), 'classic')['name']).toBe('Example')
  })
})

describe('prependVersion', () => {
  // Index 0 is what AltStore treats as the latest release, so order is meaning.
  it('puts the new version first', () => {
    const app = prependVersion({ bundleIdentifier: 'a', versions: [ipa] }, pal)
    expect((app['versions'] as { version: string }[])[0]?.version).toBe('2.0.0')
  })

  it('refuses a duplicate of the same kind, version and build', () => {
    expect(() => prependVersion({ bundleIdentifier: 'a', versions: [ipa] }, { ...ipa })).toThrow(/already exists/)
  })

  it('knows a duplicate whose link is the bare folder, in an app with a marketplaceID', () => {
    const app = { bundleIdentifier: 'a', marketplaceID: '42', versions: [{ ...pal, downloadURL: 'https://e.com/a' }] }

    expect(() => prependVersion(app, pal)).toThrow(/already exists/)
    expect(prependVersion(app, pal, { force: true })['versions']).toEqual([pal])
  })

  it('replaces it when forced, rather than adding a second', () => {
    const app = prependVersion({ bundleIdentifier: 'a', versions: [ipa] }, { ...ipa, size: 99 }, { force: true })
    expect(app['versions']).toHaveLength(1)
    expect((app['versions'] as { size: number }[])[0]?.size).toBe(99)
  })

  it('does not consider two builds of one version a duplicate', () => {
    const app = prependVersion(
      { bundleIdentifier: 'a', versions: [{ ...ipa, buildVersion: '1' }] },
      { ...ipa, buildVersion: '2' }
    )
    expect(app['versions']).toHaveLength(2)
  })
})

describe('resolveUrls', () => {
  const base = 'https://demo.example/feeds/'

  // A relative URL in a published feed reaches a device as a broken link: AltStore resolves nothing.
  it('makes a relative URL absolute against baseURL', () => {
    expect(resolveUrls({ iconURL: 'assets/icon.png' }, base)).toEqual({
      iconURL: 'https://demo.example/feeds/assets/icon.png'
    })
  })

  it('strips a leading ./', () => {
    expect(resolveUrls({ iconURL: './assets/icon.png' }, base)).toEqual({
      iconURL: 'https://demo.example/feeds/assets/icon.png'
    })
  })

  it('leaves an absolute URL alone', () => {
    expect(resolveUrls({ iconURL: 'https://cdn.example/i.png' }, base)).toEqual({
      iconURL: 'https://cdn.example/i.png'
    })
  })

  it('does not touch a string that is not under a URL key', () => {
    expect(resolveUrls({ name: 'assets/not-a-url' }, base)).toEqual({ name: 'assets/not-a-url' })
  })

  it('descends into arrays and nested objects', () => {
    expect(resolveUrls({ apps: [{ versions: [{ downloadURL: 'a.ipa' }] }] }, base)).toEqual({
      apps: [{ versions: [{ downloadURL: 'https://demo.example/feeds/a.ipa' }] }]
    })
  })

  it('resolves the values of assetURLs, which is a map rather than a key', () => {
    expect(resolveUrls({ assetURLs: { manifest: 'app/manifest.json' } }, base)).toEqual({
      assetURLs: { manifest: 'https://demo.example/feeds/app/manifest.json' }
    })
  })

  it('changes nothing when the tree has no baseURL', () => {
    expect(resolveUrls({ iconURL: 'assets/icon.png' }, undefined)).toEqual({ iconURL: 'assets/icon.png' })
  })
})

describe('buildOutput resolves as it builds', () => {
  it('publishes absolute URLs even though the tree holds relative ones', () => {
    const built = buildOutput(
      tree({
        meta: { name: 'E', baseURL: 'https://demo.example/feeds/', iconURL: 'assets/source.png' },
        apps: [appEntry('a', { bundleIdentifier: 'a', name: 'A', iconURL: 'assets/a.png', versions: [ipa] })]
      }),
      'classic'
    )
    expect(built['iconURL']).toBe('https://demo.example/feeds/assets/source.png')
    expect((built['apps'] as Record<string, unknown>[])[0]?.['iconURL']).toBe('https://demo.example/feeds/assets/a.png')
  })
})
