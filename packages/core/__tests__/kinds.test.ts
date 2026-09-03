import { describe, expect, it } from 'vitest'
import { appKinds, sourceKind, versionKind } from '../src/kinds.ts'

const version = (over: Record<string, unknown>) => ({ version: '1.0', ...over })
const app = (...versions: Record<string, unknown>[]) => ({ versions })

describe('versionKind', () => {
  it('is ipa when the download URL ends in .ipa', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/app.ipa' }))).toBe('ipa')
  })

  it('ignores the query and fragment when looking at the extension', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/app.ipa?token=1#x' }))).toBe('ipa')
  })

  it('is case-insensitive about the extension', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/App.IPA' }))).toBe('ipa')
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
