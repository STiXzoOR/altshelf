import { describe, expect, it } from 'vitest'
import { appKinds, settleKinds, sourceKind, versionKind } from '../src/kinds.ts'

const version = (over: Record<string, unknown>) => ({ version: '1.0', ...over })
const app = (...versions: Record<string, unknown>[]) => ({ versions })

describe('versionKind', () => {
  it('is ipa when the download URL ends in .ipa', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/app.ipa' }))).toBe('ipa')
  })

  it('ignores the query and fragment when looking at the extension', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/app.ipa?token=1#x' }))).toBe('ipa')
  })

  it('reads an encoded dot in the path as it does in the query', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/Name%2Eipa' }))).toBe('ipa')
  })

  it('is case-insensitive about the extension', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/App.IPA' }))).toBe('ipa')
  })

  it.each([
    'https://proxy.example/apps?=owner/repo/releases/download/1-1-2026/Name_1.0_%40owner.ipa',
    'https://proxy.example/get.php?file=owner%2Frepo%2FName.ipa',
    'https://proxy.example/get?file=Name%2Eipa',
    'https://proxy.example/get?file=Name.IPA',
    'https://proxy.example/get?file=100%Name.ipa',
    'https://proxy.example/?file=Name.ipa'
  ])('is ipa when the file is named at the end of the query: %s', (downloadURL) => {
    expect(versionKind(version({ downloadURL }))).toBe('ipa')
  })

  it('is pal for a manifest, whatever its query ends in', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/a/manifest.json?from=Name.ipa' }))).toBe('pal')
  })

  it('is pal when the version carries assetURLs', () => {
    expect(versionKind(version({ assetURLs: { 'app.adp': 'https://example.com/a' } }))).toBe('pal')
  })

  it.each([
    'https://example.com/app/manifest.json',
    'https://example.com/app/',
    'https://example.com/app.adp/',
    'https://example.com/apps/x/manifest.json'
  ])('is pal for the ADP shape %s', (downloadURL) => {
    expect(versionKind(version({ downloadURL }))).toBe('pal')
  })

  it('trusts an explicit kind over the URL', () => {
    expect(versionKind(version({ kind: 'pal', downloadURL: 'https://example.com/app.ipa' }))).toBe('pal')
  })

  // The predecessor spelled PAL "adp". Feeds written against it still say so.
  it('accepts the predecessor spelling of an explicit kind', () => {
    expect(versionKind(version({ kind: 'adp' }))).toBe('pal')
  })

  it.each([
    version({ downloadURL: 'https://example.com/download' }),
    version({ downloadURL: 'https://example.com/adps/name/2_0_2' }),
    version({ downloadURL: 'https://example.com/Name.tipa' }),
    version({ downloadURL: 'https://example.com/get?file=Name.tipa' }),
    version({ downloadURL: 'https://example.com/get?file=Name.ipa.zip' }),
    version({}),
    version({ downloadURL: 42 }),
    version({ downloadURL: 'not a url' })
  ])('is null when it cannot be told: %o', (input) => {
    expect(versionKind(input)).toBeNull()
  })
})

describe('appKinds', () => {
  it('collects every kind its versions have', () => {
    const kinds = appKinds(
      app({ downloadURL: 'https://example.com/a.ipa' }, { assetURLs: { 'b.adp': 'https://example.com/b' } })
    )
    expect([...kinds].toSorted()).toEqual(['ipa', 'pal'])
  })

  it('leaves out versions whose kind cannot be told', () => {
    expect([...appKinds(app({ downloadURL: 'https://example.com/x' }))]).toEqual([])
  })
})

describe('settleKinds', () => {
  const palApp = (downloadURL: string, marketplaceID: unknown = '6448391144') => ({
    ...app({ downloadURL }),
    marketplaceID
  })
  const kindWith = (...apps: Parameters<typeof settleKinds>[0]) => versionKind(settleKinds(apps)[0]!.versions?.[0])

  it.each([
    'https://example.com/adp',
    'https://example.com/adps/name/2_0_2',
    'https://example.com/ADPS/1.4.1',
    'https://example.com/adps/name/v1.0rc',
    'https://example.com/v1.beta/2_0',
    'https://example.com/adps/name?v=2.0',
    'https://www.patreon.com/posts/name-1-0-42',
    'adps/name/2_0_2'
  ])('is pal for a link that names no file, in an app with a marketplace identifier: %s', (downloadURL) => {
    expect(kindWith(palApp(downloadURL))).toBe('pal')
    expect(kindWith(palApp(downloadURL), app({ downloadURL: 'https://example.com/Name.ipa' }))).toBe('pal')
  })

  it('takes the identifier as a number too, as a feed may write it', () => {
    expect(kindWith(palApp('https://example.com/adp', 6448391144))).toBe('pal')
  })

  it.each(['', ' ', null, undefined])('takes an empty identifier for none: %o', (marketplaceID) => {
    expect(kindWith({ ...palApp('https://example.com/adp'), marketplaceID })).toBeNull()
  })

  // AltStore PAL refuses a source with such an app in it, so a Get for it would only fail.
  it('says nothing of an app without one, however much of its source is PAL', () => {
    const manifest = app({ downloadURL: 'https://example.com/adps/name/2_0_b/manifest.json' })
    expect(kindWith(app({ downloadURL: 'https://example.com/adps/name/2_0_2' }), manifest)).toBeNull()
    expect(kindWith(app({ downloadURL: 'https://example.com/b' }), palApp('https://example.com/a'))).toBeNull()
  })

  it('lets an ipa be one', () => {
    expect(kindWith(palApp('https://example.com/Name.ipa'))).toBe('ipa')
    expect(kindWith(palApp('https://example.com/get?file=Name.ipa'))).toBe('ipa')
  })

  it.each([
    'https://example.com/Name.zip',
    'https://example.com/Name.tipa',
    'https://example.com/Name%2Etipa',
    'https://example.com/Name.dylib',
    'https://example.com/Name.7z',
    'https://example.com/get.php?id=1',
    'https://example.com/get?file=Name.deb',
    'https://example.com/get?Name.deb',
    'https://example.com/get?file=Name.ipa&token=abc',
    'https://example.com/get?file=Name.zip&token=abc',
    'https://example.com/get?file=Name%2Ezip&token=abc',
    'https://example.com/get?file=Name.zip/download',
    'https://example.com/files/Name.ipa/download',
    'https://example.com/files/Name.DEB/download',
    'https://example.com/Name.ipa.',
    'https://example.com/Name.zip.',
    'https://example.com/get#Name.ipa'
  ])('leaves a link that names some file: %s', (downloadURL) => {
    expect(kindWith(palApp(downloadURL))).toBeNull()
  })

  it.each(['mailto:someone@example', 'javascript:void', 'itms-services://example/adp'])(
    'leaves an address that is not the web’s: %s',
    (downloadURL) => {
      expect(kindWith(palApp(downloadURL))).toBeNull()
    }
  )

  it('leaves a version without a link', () => {
    expect(versionKind(settleKinds([{ ...app({}), marketplaceID: '42' }])[0]!.versions[0])).toBeNull()
  })

  it('changes neither what it was given nor a version that says its own kind', () => {
    const folder = palApp('https://example.com/a/2_0')
    const manifest = palApp('https://example.com/a/2_0/manifest.json')
    const [settled, untouched] = settleKinds([folder, manifest])
    expect(folder.versions[0]).not.toHaveProperty('kind')
    expect(settled!.versions[0]).toHaveProperty('kind', 'pal')
    expect(untouched).toEqual(manifest)
  })
})

describe('sourceKind', () => {
  it('is classic when every app is ipa only', () => {
    expect(sourceKind([app({ downloadURL: 'https://example.com/a.ipa' })])).toBe('classic')
  })

  it('is pal when every app is pal only', () => {
    expect(sourceKind([app({ downloadURL: 'https://example.com/a/manifest.json' })])).toBe('pal')
  })

  it('is mixed when the source offers both', () => {
    expect(
      sourceKind([app({ downloadURL: 'https://example.com/a.ipa' }), app({ downloadURL: 'https://example.com/b/' })])
    ).toBe('mixed')
  })

  it('is mixed when the ipa is one a proxy names in its query', () => {
    expect(
      sourceKind([
        app({ downloadURL: 'https://proxy.example/apps?=owner/repo/Name.ipa' }),
        app({ downloadURL: 'https://example.com/b/' })
      ])
    ).toBe('mixed')
  })

  it('is mixed when one app itself offers both', () => {
    expect(
      sourceKind([app({ downloadURL: 'https://example.com/a.ipa' }, { downloadURL: 'https://example.com/b/' })])
    ).toBe('mixed')
  })

  // A source whose kind cannot be told from any version is treated as classic: that is what the clients assume,
  // and offering the Classic scheme to a source that turns out to be PAL fails visibly rather than silently.
  it('falls back to classic when nothing can be told', () => {
    expect(sourceKind([])).toBe('classic')
    expect(sourceKind([app({ downloadURL: 'https://example.com/x' })])).toBe('classic')
  })
})
