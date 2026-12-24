import { describe, expect, it } from 'vitest'
import { normalizeApp, normalizeApps, type NormalizeContext } from '../src/normalize-app.ts'
import { createWarnings } from '../src/warnings.ts'

const context = (): NormalizeContext => ({ warnings: createWarnings() })
const codes = (ctx: NormalizeContext) => ctx.warnings.list().map((warning) => warning.code)

const base = { bundleIdentifier: 'com.example.app', name: 'Example' }
const legacy = {
  version: '1.2.3',
  versionDate: '2026-09-02',
  versionDescription: 'Fixed things',
  downloadURL: 'https://example.com/a.ipa',
  size: 1024
}

describe('legacy-version', () => {
  it('synthesises one version from the legacy top-level keys', () => {
    const ctx = context()
    const app = normalizeApp({ ...base, ...legacy }, ctx)
    expect(app?.versions).toHaveLength(1)
    expect(app?.versions[0]).toMatchObject({
      version: '1.2.3',
      size: 1024,
      downloadURL: 'https://example.com/a.ipa',
      localizedDescription: 'Fixed things'
    })
    expect(codes(ctx)).toContain('legacy-version')
  })

  it('does not fire for an app that already uses versions[]', () => {
    const ctx = context()
    normalizeApp({ ...base, versions: [{ ...legacy, date: '2026-09-02' }] }, ctx)
    expect(codes(ctx)).not.toContain('legacy-version')
  })
})

describe('legacy-and-versions', () => {
  it('lets versions[] win and drops the legacy keys', () => {
    const ctx = context()
    const app = normalizeApp(
      {
        ...base,
        ...legacy,
        versions: [{ version: '2.0.0', date: '2026-09-02', downloadURL: 'https://example.com/new.ipa', size: 2048 }]
      },
      ctx
    )
    expect(app?.versions).toHaveLength(1)
    expect(app?.versions[0]?.version).toBe('2.0.0')
    expect(codes(ctx)).toContain('legacy-and-versions')
  })
})

describe('legacy-permissions', () => {
  it('splits a flat permissions array into privacy keys and entitlements', () => {
    const ctx = context()
    const app = normalizeApp(
      {
        ...base,
        permissions: [{ type: 'NSCameraUsageDescription', usageDescription: 'To scan.' }, { type: 'get-task-allow' }]
      },
      ctx
    )
    expect(app?.appPermissions).toEqual({
      entitlements: ['get-task-allow'],
      privacy: { NSCameraUsageDescription: 'To scan.' }
    })
    expect(codes(ctx)).toContain('legacy-permissions')
  })

  it('does not fire for the canonical appPermissions shape', () => {
    const ctx = context()
    const app = normalizeApp(
      { ...base, appPermissions: { entitlements: ['get-task-allow'], privacy: { NSCameraUsageDescription: 'x' } } },
      ctx
    )
    expect(app?.appPermissions?.entitlements).toEqual(['get-task-allow'])
    expect(codes(ctx)).not.toContain('legacy-permissions')
  })
})

describe('legacy-screenshots', () => {
  it('maps screenshotURLs onto iphone screenshots', () => {
    const ctx = context()
    const app = normalizeApp({ ...base, screenshotURLs: ['https://example.com/1.png'] }, ctx)
    expect(app?.screenshots).toEqual([{ device: 'iphone', url: 'https://example.com/1.png' }])
    expect(codes(ctx)).toContain('legacy-screenshots')
  })
})

describe('screenshot-shape', () => {
  it('flattens the iphone and ipad dictionary, keeping the device', () => {
    const ctx = context()
    const app = normalizeApp(
      { ...base, screenshots: { iphone: ['https://example.com/1.png'], ipad: ['https://example.com/2.png'] } },
      ctx
    )
    expect(app?.screenshots).toEqual([
      { device: 'iphone', url: 'https://example.com/1.png' },
      { device: 'ipad', url: 'https://example.com/2.png' }
    ])
    expect(codes(ctx)).toContain('screenshot-shape')
  })

  it('turns bare strings into objects', () => {
    const ctx = context()
    const app = normalizeApp({ ...base, screenshots: ['https://example.com/1.png'] }, ctx)
    expect(app?.screenshots).toEqual([{ device: 'iphone', url: 'https://example.com/1.png' }])
    expect(codes(ctx)).toContain('screenshot-shape')
  })

  it('keeps width and height from an object screenshot, and does not warn', () => {
    const ctx = context()
    const app = normalizeApp(
      { ...base, screenshots: [{ imageURL: 'https://example.com/1.png', width: 1290, height: 2796 }] },
      ctx
    )
    expect(app?.screenshots).toEqual([
      { device: 'iphone', url: 'https://example.com/1.png', width: 1290, height: 2796 }
    ])
    expect(codes(ctx)).not.toContain('screenshot-shape')
  })

  it('warns once for a mixed array', () => {
    const ctx = context()
    const app = normalizeApp(
      { ...base, screenshots: ['https://example.com/1.png', { url: 'https://example.com/2.png' }] },
      ctx
    )
    expect(app?.screenshots).toHaveLength(2)
    expect(codes(ctx)).toContain('screenshot-shape')
  })
})

describe('marketplace-id-number', () => {
  it('turns a numeric marketplaceID into a string', () => {
    const ctx = context()
    const app = normalizeApp(
      { ...base, versions: [{ version: '1', date: '2026-09-02', downloadURL: 'https://e.com/a/', marketplaceID: 42 }] },
      ctx
    )
    expect(app?.versions[0]?.marketplaceID).toBe('42')
    expect(codes(ctx)).toContain('marketplace-id-number')
  })

  it('does the same to the one of the app', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, marketplaceID: 6448391144 }, ctx)?.marketplaceID).toBe('6448391144')
    expect(codes(ctx)).toContain('marketplace-id-number')
  })
})

describe('marketplaceID of an app', () => {
  it('is kept', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, marketplaceID: ' 6448391144 ' }, ctx)?.marketplaceID).toBe('6448391144')
    expect(codes(ctx)).not.toContain('marketplace-id-number')
  })

  // Two feeds of the corpus write it so, for an app that is an ipa.
  it.each(['', ' ', null])('is none when it is empty: %o', (marketplaceID) => {
    expect(normalizeApp({ ...base, marketplaceID }, context())).not.toHaveProperty('marketplaceID')
  })
})

describe('kind of a version', () => {
  const kindOf = (kind: unknown) => {
    const ctx = context()
    const versions = [{ version: '1', date: '2026-09-02T00:00:00.000Z', downloadURL: 'https://e.com/get', kind }]
    return { kind: normalizeApp({ ...base, versions }, ctx)?.versions[0]?.kind, codes: codes(ctx) }
  }

  it.each([
    ['pal', 'pal'],
    ['adp', 'pal'],
    ['ipa', 'ipa']
  ])('is kept when the feed says %s', (said, kind) => {
    expect(kindOf(said)).toEqual({ kind, codes: [] })
  })

  it('is dropped, and said to be, when it is no kind there is', () => {
    expect(kindOf('dmg')).toEqual({ kind: undefined, codes: ['unknown-key'] })
  })
})

describe('size-string', () => {
  it('parses a size given as a string of digits', () => {
    const ctx = context()
    const app = normalizeApp({ ...base, ...legacy, size: '2048' }, ctx)
    expect(app?.versions[0]?.size).toBe(2048)
    expect(codes(ctx)).toContain('size-string')
  })

  it.each([[100_000_000_000_000_000], ['100000000000000000'], [1e300], [Number.MAX_SAFE_INTEGER + 1]])(
    'drops the size %s, which no number holds exactly',
    (size) => {
      expect(normalizeApp({ ...base, ...legacy, size }, context())?.versions[0]?.size).toBe(0)
    }
  )

  it('keeps the largest size a number holds exactly', () => {
    const size = Number.MAX_SAFE_INTEGER
    expect(normalizeApp({ ...base, ...legacy, size }, context())?.versions[0]?.size).toBe(size)
  })

  it('drops a size that is not a number at all, rather than guessing', () => {
    const ctx = context()
    const app = normalizeApp({ ...base, ...legacy, size: '12 MB' }, ctx)
    expect(app?.versions[0]?.size).toBe(0)
    expect(codes(ctx)).not.toContain('size-string')
  })
})

describe('tint-no-hash', () => {
  it('converts a hex tint without a hash into oklch', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, tintColor: '1a2b3c' }, ctx)?.tintColor).toMatch(/^oklch\(/)
    expect(codes(ctx)).toContain('tint-no-hash')
  })

  it('does not fire for a tint that already has one', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, tintColor: '#1A2B3C' }, ctx)?.tintColor).toMatch(/^oklch\(/)
    expect(codes(ctx)).not.toContain('tint-no-hash')
  })
})

describe('date-format', () => {
  it('canonicalises a date-only value to an ISO instant', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, ...legacy }, ctx)?.versions[0]?.date).toBe('2026-09-02T00:00:00.000Z')
    expect(codes(ctx)).toContain('date-format')
  })

  it('does not fire for a date that is already an ISO instant', () => {
    const ctx = context()
    normalizeApp({ ...base, ...legacy, versionDate: '2026-09-02T00:00:00.000Z' }, ctx)
    expect(codes(ctx)).not.toContain('date-format')
  })
})

describe('duplicate-bundle', () => {
  it('keeps the first occurrence and drops later ones', () => {
    const ctx = context()
    const apps = normalizeApps(
      [
        { bundleIdentifier: 'com.example.app', name: 'First' },
        { bundleIdentifier: 'com.example.app', name: 'Second' }
      ],
      ctx
    )
    expect(apps).toHaveLength(1)
    expect(apps[0]?.name).toBe('First')
    expect(codes(ctx)).toContain('duplicate-bundle')
  })

  it('counts repeats rather than listing every duplicated id', () => {
    const ctx = context()
    normalizeApps(
      Array.from({ length: 20 }, (_, index) => ({ bundleIdentifier: `com.example.${index % 4}`, name: 'x' })),
      ctx
    )
    const duplicate = ctx.warnings.list().filter((warning) => warning.code === 'duplicate-bundle')
    expect(duplicate).toHaveLength(1)
    expect(duplicate[0]?.count).toBe(16)
  })
})

describe('category', () => {
  it('normalises a capitalised category and says so', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, category: 'Games' }, ctx)?.category).toBe('games')
    expect(codes(ctx)).toContain('category')
  })

  it('falls back to other for one nobody documents', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, category: 'dylib' }, ctx)?.category).toBe('other')
    expect(codes(ctx)).toContain('category')
  })

  it('does not fire for a documented category', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, category: 'games' }, ctx)?.category).toBe('games')
    expect(codes(ctx)).not.toContain('category')
  })

  it('defaults a missing category to other without warning', () => {
    const ctx = context()
    expect(normalizeApp(base, ctx)?.category).toBe('other')
    expect(codes(ctx)).not.toContain('category')
  })
})

describe('localized-keys', () => {
  it('inverts the undocumented keys into a locale bag', () => {
    const ctx = context()
    const app = normalizeApp(
      {
        ...base,
        localizedDescriptions: { en: 'Hello', fr: 'Bonjour' },
        localizedSubtitles: { fr: 'Sous-titre' }
      },
      ctx
    )
    expect(app?.localized).toEqual({
      en: { description: 'Hello' },
      fr: { description: 'Bonjour', subtitle: 'Sous-titre' }
    })
    expect(codes(ctx)).toContain('localized-keys')
  })

  it('accepts the underscore-prefixed spelling the corpus contains', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, _localizedDescriptions: { en: 'Hi' } }, ctx)?.localized).toEqual({
      en: { description: 'Hi' }
    })
  })
})

// AltStore documents four optional fields of an app's `patreon` object: `pledge`, a number; `currency`, an ISO code;
// `benefit`, a campaign benefit's identifier; and `tiers`, a list of tier identifiers. An empty object means every
// paying patron. Fourteen apps in the corpus carry the object: nine with `pledge`, eight of those with `benefit`,
// three with `tiers` alone, two empty, and none with `currency`. AltStore's own feed adds an undocumented `hidden`.
describe('patreon', () => {
  const patreonOf = (raw: Record<string, unknown>) => normalizeApp({ ...base, ...raw }, context())?.patreon

  it('keeps the terms, without calling the key unknown', () => {
    const ctx = context()
    const patreon = { pledge: 3, currency: 'EUR', benefit: '1186336', tiers: ['5007319', '5016009'] }
    const app = normalizeApp({ ...base, patreon }, ctx)
    expect(app?.patreon).toEqual(patreon)
    expect(codes(ctx)).not.toContain('unknown-key')
  })

  it('keeps an empty object, which asks for any paid pledge', () => {
    expect(patreonOf({ patreon: {} })).toEqual({})
  })

  it('drops a field of the wrong type and a field nobody documented', () => {
    expect(patreonOf({ patreon: { pledge: '3', benefit: '1186336', hidden: true, tiers: [7, '8'] } })).toEqual({
      benefit: '1186336',
      tiers: ['8']
    })
  })

  it('is absent when the feed gives something that is not an object', () => {
    expect(patreonOf({ patreon: 'yes' })).toBeUndefined()
  })

  it('still keeps the link to the campaign beside it', () => {
    const app = normalizeApp({ ...base, patreonURL: 'https://patreon.com/example', patreon: { pledge: 3 } }, context())
    expect(app).toMatchObject({ patreonURL: 'https://patreon.com/example', patreon: { pledge: 3 } })
  })
})

describe('unknown-key', () => {
  it('reports each distinct key once and drops it', () => {
    const ctx = context()
    const app = normalizeApp({ ...base, requires_jailbreak: true, install_notes: 'x', tags: [] }, ctx)
    expect(app).not.toHaveProperty('requires_jailbreak')
    const unknown = ctx.warnings.list().filter((warning) => warning.code === 'unknown-key')
    expect(unknown.map((warning) => warning.detail).toSorted()).toEqual(['install_notes', 'requires_jailbreak', 'tags'])
  })
})

describe('bundle-id-spelling', () => {
  it('accepts bundleID and says which spelling it found', () => {
    const ctx = context()
    expect(normalizeApp({ bundleID: 'com.example.app', name: 'Example' }, ctx)?.bundleIdentifier).toBe(
      'com.example.app'
    )
    expect(codes(ctx)).toContain('bundle-id-spelling')
  })

  it('prefers bundleIdentifier when both are present', () => {
    const ctx = context()
    expect(normalizeApp({ ...base, bundleID: 'com.other.app' }, ctx)?.bundleIdentifier).toBe('com.example.app')
    expect(codes(ctx)).not.toContain('bundle-id-spelling')
  })
})

describe('bundle-id-spaces', () => {
  it.each([' com.example.app', 'com.example.app ', '  com.example.app\n', '\u00A0com.example.app'])(
    'reads %j without what is around it, and says so',
    (bundleIdentifier) => {
      const ctx = context()
      expect(normalizeApp({ bundleIdentifier, name: 'Example' }, ctx)?.bundleIdentifier).toBe('com.example.app')
      expect(codes(ctx)).toContain('bundle-id-spaces')
    }
  )

  it('leaves a space inside one, which is what the publisher called it', () => {
    const ctx = context()
    expect(normalizeApp({ bundleIdentifier: 'com.example.My App', name: 'Example' }, ctx)?.bundleIdentifier).toBe(
      'com.example.My App'
    )
    expect(codes(ctx)).not.toContain('bundle-id-spaces')
  })

  it('makes one app of two whose ids differ by a space, and keeps the first', () => {
    const ctx = context()
    const apps = normalizeApps(
      [
        { bundleIdentifier: ' com.example.app', name: 'First' },
        { bundleIdentifier: 'com.example.app', name: 'Second' },
        { bundleIdentifier: 'com.example.app ', name: 'Third' }
      ],
      ctx
    )
    expect(apps.map((app) => [app.bundleIdentifier, app.name])).toEqual([['com.example.app', 'First']])
    expect(codes(ctx)).toContain('duplicate-bundle')
  })

  it('drops an entry whose id is nothing but spaces', () => {
    const ctx = context()
    expect(normalizeApp({ bundleIdentifier: '  ', name: 'Example' }, ctx)).toBeUndefined()
    expect(codes(ctx)).toContain('unusable-app')
  })
})

describe('unusable-app', () => {
  it.each([[{ name: 'No identifier' }], [{ bundleIdentifier: 'com.example.app' }], ['not an object'], [null], [42]])(
    'drops %o and says so',
    (entry) => {
      const ctx = context()
      expect(normalizeApp(entry, ctx)).toBeUndefined()
      expect(codes(ctx)).toContain('unusable-app')
    }
  )

  it('leaves the usable apps alone', () => {
    const ctx = context()
    expect(normalizeApps([base, 'junk', { name: 'no id' }], ctx)).toHaveLength(1)
  })
})

describe('an explicit empty permission set', () => {
  // Declaring no permissions is a statement, not an absence. The validator asks maintainers to write `[]` and
  // `{}` precisely so a reader can tell "needs nothing" from "never said".
  it('is kept, so the validator does not report it as missing', () => {
    const ctx = context()
    const app = normalizeApp({ ...base, appPermissions: { entitlements: [], privacy: {} } }, ctx)
    expect(app?.appPermissions).toEqual({ entitlements: [], privacy: {} })
  })

  it('is still absent when the app never mentioned permissions', () => {
    expect(normalizeApp(base, context())?.appPermissions).toBeUndefined()
  })
})
