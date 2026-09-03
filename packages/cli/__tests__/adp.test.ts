import { describe, expect, it } from 'vitest'
import { adpRootURL, fetchManifest, parseManifest, versionFromManifest } from '../src/adp.ts'
import { createFakeIo } from '../src/test-support/fake-io.ts'

const raw = {
  bundleId: 'com.example.app',
  appleItemId: 6448391144,
  shortVersionString: '1.2.3',
  bundleVersion: 42,
  minimumSystemVersions: { ios: '17.4' },
  variants: [
    { publicId: 'v1', assetPath: 'assets/App-arm64.aar', variantDetails: { compressedSize: 5000 } },
    { publicId: 'v2', assetPath: 'assets/App-arm64e.aar', variantDetails: { compressedSize: 9000 } }
  ],
  deltas: [{ publicId: 'd1', assetPath: 'assets/Delta-1.aar' }]
}

describe('adpRootURL', () => {
  it.each([
    ['https://e.com/app/manifest.json', 'https://e.com/app/'],
    ['https://e.com/app', 'https://e.com/app/'],
    ['https://e.com/app/', 'https://e.com/app/'],
    ['https://e.com/app/manifest.json?v=2#x', 'https://e.com/app/']
  ])('turns %s into %s', (input, expected) => {
    expect(adpRootURL(input)).toBe(expected)
  })
})

describe('parseManifest', () => {
  it('reads the fields a version needs', () => {
    expect(parseManifest(raw)).toMatchObject({
      bundleIdentifier: 'com.example.app',
      marketplaceID: '6448391144',
      version: '1.2.3',
      buildVersion: '42',
      minOSVersion: '17.4'
    })
  })

  // A device downloads one variant, so the size that matters is the largest, not the total.
  it('takes the size of the largest variant', () => {
    expect(parseManifest(raw).size).toBe(9000)
  })

  it('reduces asset paths to file names', () => {
    expect(parseManifest(raw).variants.map((v) => v.file)).toEqual(['App-arm64.aar', 'App-arm64e.aar'])
  })

  it('turns the numeric ids into strings, because the feed format wants strings', () => {
    const parsed = parseManifest(raw)
    expect(parsed.marketplaceID).toBeTypeOf('string')
    expect(parsed.buildVersion).toBeTypeOf('string')
  })

  it.each([[{}], [{ variants: 'no' }], [null], ['text']])('refuses %o', (input) => {
    expect(() => parseManifest(input)).toThrow(/not an ADP manifest/)
  })
})

describe('versionFromManifest', () => {
  const manifest = parseManifest(raw)

  it('points the download at the directory, not the manifest', () => {
    const version = versionFromManifest(manifest, {
      manifestURL: 'https://e.com/app/manifest.json',
      date: '2026-09-02T00:00:00Z'
    })
    expect(version['downloadURL']).toBe('https://e.com/app/')
  })

  it('leaves out what it does not know rather than writing undefined', () => {
    const version = versionFromManifest(manifest, { manifestURL: 'https://e.com/app/', date: '2026-09-02T00:00:00Z' })
    expect(version).not.toHaveProperty('localizedDescription')
    expect(version).not.toHaveProperty('assetURLs')
  })

  it('maps every asset when the ADP is published as release assets', () => {
    const version = versionFromManifest(manifest, {
      manifestURL: 'https://e.com/app/',
      date: '2026-09-02T00:00:00Z',
      releaseBase: 'https://github.com/o/r/releases/download/v1/'
    })
    expect(version['assetURLs']).toMatchObject({
      manifest: 'https://github.com/o/r/releases/download/v1/manifest.json',
      signature: 'https://github.com/o/r/releases/download/v1/signature',
      'App-arm64': 'https://github.com/o/r/releases/download/v1/App-arm64.aar',
      'Delta-1': 'https://github.com/o/r/releases/download/v1/Delta-1.aar'
    })
  })
})

describe('fetchManifest', () => {
  it('appends manifest.json to a directory URL', async () => {
    let asked = ''
    const io = createFakeIo({
      fetch: async (url: unknown) => {
        asked = String(url)
        return new Response(JSON.stringify(raw), { status: 200 })
      }
    })
    await fetchManifest(io, 'https://e.com/app')
    expect(asked).toBe('https://e.com/app/manifest.json')
  })

  it('says so when the body is not JSON', async () => {
    const io = createFakeIo({ fetch: async () => new Response('<html>', { status: 200 }) })
    await expect(fetchManifest(io, 'https://e.com/app/manifest.json')).rejects.toThrow(/not JSON/)
  })
})
