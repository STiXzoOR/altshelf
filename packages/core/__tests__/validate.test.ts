import { describe, expect, it } from 'vitest'
import { parseFeed } from '../src/parse.ts'
import type { App, News, Source } from '../src/schema.ts'
import { hasErrors, validateSource } from '../src/validate.ts'

const source = (over: Partial<Source> = {}): Source => ({ id: 'example.com', name: 'Example', ...over })

const version = (over: Record<string, unknown> = {}) =>
  ({
    version: '1.0.0',
    date: '2026-09-02T00:00:00.000Z',
    downloadURL: 'https://example.com/a.ipa',
    size: 1024,
    minOSVersion: '17.4',
    localizedDescription: 'Notes',
    ...over
  }) as App['versions'][number]

const app = (over: Partial<App> = {}): App => ({
  bundleIdentifier: 'com.example.app',
  name: 'Example',
  category: 'utilities',
  subtitle: 'A thing',
  screenshots: [{ device: 'iphone', url: 'https://example.com/1.png' }],
  versions: [version()],
  appPermissions: { entitlements: [], privacy: {} },
  ...over
})

const news = (over: Partial<News> = {}): News => ({
  identifier: 'n1',
  title: 'Hello',
  date: '2026-09-02T00:00:00.000Z',
  ...over
})

const codes = (...args: Parameters<typeof validateSource>) => validateSource(...args).map((d) => d.code)

describe('a well-formed source', () => {
  it('produces no diagnostics at all', () => {
    expect(validateSource(source(), [app()])).toEqual([])
    expect(hasErrors(validateSource(source(), [app()]))).toBe(false)
  })
})

describe('E01 shape', () => {
  it('reports a value that does not match the canonical schema', () => {
    expect(codes(source({ name: '' }), [app()])).toContain('E01')
  })
})

describe('E03 and E04 duplicate identity', () => {
  it('reports a duplicated bundle identifier', () => {
    expect(codes(source(), [app(), app()])).toContain('E03')
  })

  it('reports a duplicated news identifier', () => {
    expect(codes(source(), [app()], [news(), news()])).toContain('E04')
  })
})

describe('E05 and W02 featured apps', () => {
  it('reports a featured app that is not in the source', () => {
    expect(codes(source({ featuredApps: ['com.nope.app'] }), [app()])).toContain('E05')
  })

  it('accepts one that is', () => {
    expect(codes(source({ featuredApps: ['com.example.app'] }), [app()])).not.toContain('E05')
  })

  it('warns when more are featured than AltStore will show', () => {
    const apps = Array.from({ length: 6 }, (_, index) => app({ bundleIdentifier: `com.example.${index}` }))
    const featured = apps.map((entry) => entry.bundleIdentifier)
    expect(codes(source({ featuredApps: featured }), apps)).toContain('W02')
  })
})

describe('E06 https', () => {
  it.each([
    [source({ iconURL: 'http://example.com/i.png' }), [app()]],
    [source(), [app({ versions: [version({ downloadURL: 'http://example.com/a.ipa' })] })]]
  ] as const)('reports a plain http URL', (src, apps) => {
    expect(codes(src, [...apps])).toContain('E06')
  })
})

describe('E08 tint', () => {
  it('reports a tint that is not oklch, because normalisation produces oklch', () => {
    expect(codes(source({ tintColor: '#1A2B3C' }), [app()])).toContain('E08')
  })

  it('accepts oklch', () => {
    expect(codes(source({ tintColor: 'oklch(0.5 0.1 200)' }), [app()])).not.toContain('E08')
  })
})

describe('E09 dates', () => {
  it('reports a date that is not a full ISO instant', () => {
    expect(codes(source(), [app({ versions: [version({ date: '2026-09-02' })] })])).toContain('E09')
  })
})

describe('E10 category', () => {
  it('reports a category outside the documented set', () => {
    expect(codes(source(), [app({ category: 'dylib' as never })])).toContain('E10')
  })
})

describe('E11 versions', () => {
  it('reports an app with no versions', () => {
    expect(codes(source(), [app({ versions: [] })])).toContain('E11')
  })

  it('reports two versions with the same number and build', () => {
    expect(codes(source(), [app({ versions: [version(), version()] })])).toContain('E11')
  })

  it('accepts two versions distinguished by their build', () => {
    const versions = [version({ buildVersion: '2' }), version({ buildVersion: '1' })]
    expect(codes(source(), [app({ versions })])).not.toContain('E11')
  })
})

describe('E12 size', () => {
  it('reports a size that is not a whole number', () => {
    expect(codes(source(), [app({ versions: [version({ size: 10.5 })] })])).toContain('E12')
  })
})

describe('E13 iPad screenshots', () => {
  it('requires width and height on an iPad screenshot', () => {
    const screenshots: App['screenshots'] = [{ device: 'ipad', url: 'https://example.com/1.png' }]
    expect(codes(source(), [app({ screenshots })])).toContain('E13')
  })

  it('accepts one that carries them', () => {
    const screenshots: App['screenshots'] = [
      { device: 'ipad', url: 'https://example.com/1.png', width: 2048, height: 2732 }
    ]
    expect(codes(source(), [app({ screenshots })])).not.toContain('E13')
  })

  it('does not ask for them on an iPhone screenshot', () => {
    expect(codes(source(), [app()])).not.toContain('E13')
  })
})

describe('E14 kind', () => {
  it('reports a download URL nothing can classify', () => {
    expect(codes(source(), [app({ versions: [version({ downloadURL: 'https://example.com/get' })] })])).toContain('E14')
  })

  it('accepts a folder without its closing slash in a feed that is otherwise PAL', () => {
    const feed = (...links: string[]) => {
      const versions = links.map((downloadURL, index) => ({ ...version({ downloadURL }), version: `${9 - index}.0` }))
      const parsed = parseFeed(JSON.stringify({ name: 'Example', apps: [{ ...app(), versions }] }), {
        url: 'https://example.com/source.json'
      })
      return codes(parsed.source, parsed.apps)
    }

    expect(feed('https://example.com/a/2_0')).toContain('E14')
    expect(feed('https://example.com/a/2_0', 'https://example.com/a/1_0/manifest.json')).not.toContain('E14')
  })
})

describe('what a feed says for E14 and E18', () => {
  const codesOf = (over: Record<string, unknown>, downloadURL: string, kind?: string) => {
    const feed = { name: 'Example', apps: [{ ...app(), ...over, versions: [version({ downloadURL, kind })] }] }
    const parsed = parseFeed(JSON.stringify(feed), { url: 'https://example.com/source.json' })
    return codes(parsed.source, parsed.apps)
  }

  it('takes the advice of E14: a version may set its kind', () => {
    expect(codesOf({}, 'https://example.com/get')).toContain('E14')
    expect(codesOf({}, 'https://example.com/get', 'ipa')).not.toContain('E14')
  })

  it('reads the marketplaceID, so E18 is only for an app without one', () => {
    expect(codesOf({}, 'https://example.com/a/manifest.json')).toContain('E18')
    const found = codesOf({ marketplaceID: '6448391144' }, 'https://example.com/a/1_0')
    expect(found).not.toContain('E18')
    expect(found).not.toContain('E14')
  })
})

describe('E15 and W07 permissions', () => {
  it('warns when appPermissions is missing entirely', () => {
    const { appPermissions: _omitted, ...rest } = app()
    expect(codes(source(), [rest as App])).toContain('W07')
  })

  it('reports entitlements that are not an array', () => {
    const broken = app({ appPermissions: { entitlements: 'nope' as never, privacy: {} } })
    expect(codes(source(), [broken])).toContain('E15')
  })
})

describe('E17 OS versions', () => {
  it.each(['seventeen', '17.4.1.2', ''])('reports minOSVersion %s', (minOSVersion) => {
    expect(codes(source(), [app({ versions: [version({ minOSVersion })] })])).toContain('E17')
  })

  it.each(['17', '17.4', '17.4.1'])('accepts %s', (minOSVersion) => {
    expect(codes(source(), [app({ versions: [version({ minOSVersion })] })])).not.toContain('E17')
  })
})

describe('E18 marketplaceID', () => {
  it('requires marketplaceID once any version is PAL', () => {
    const versions = [version({ downloadURL: 'https://example.com/app/manifest.json' })]
    expect(codes(source(), [app({ versions })])).toContain('E18')
  })

  it('is satisfied when the app carries one', () => {
    const versions = [version({ downloadURL: 'https://example.com/app/manifest.json' })]
    expect(codes(source(), [app({ versions, marketplaceID: '42' })])).not.toContain('E18')
  })
})

describe('W03 version order', () => {
  it('warns when versions are not newest first', () => {
    const versions = [version({ version: '1.0.0' }), version({ version: '2.0.0', date: '2026-09-03T00:00:00.000Z' })]
    expect(codes(source(), [app({ versions })])).toContain('W03')
  })

  it('is quiet when they are', () => {
    const versions = [version({ version: '2.0.0', date: '2026-09-03T00:00:00.000Z' }), version({ version: '1.0.0' })]
    expect(codes(source(), [app({ versions })])).not.toContain('W03')
  })
})

describe('W04 and W05 advice', () => {
  it('warns that maxOSVersion hides the app', () => {
    expect(codes(source(), [app({ versions: [version({ maxOSVersion: '18.0' })] })])).toContain('W04')
  })

  it.each([
    ['minOSVersion', app({ versions: [version({ minOSVersion: undefined })] })],
    ['localizedDescription', app({ versions: [version({ localizedDescription: undefined })] })],
    ['subtitle', app({ subtitle: undefined })],
    ['screenshots', app({ screenshots: [] })]
  ])('recommends %s', (_name, entry) => {
    expect(codes(source(), [entry])).toContain('W05')
  })
})

describe('W06 news appID', () => {
  it('warns when a news item points at an app that is not here', () => {
    expect(codes(source(), [app()], [news({ appID: 'com.nope.app' })])).toContain('W06')
  })

  it('is quiet when it points at one that is', () => {
    expect(codes(source(), [app()], [news({ appID: 'com.example.app' })])).not.toContain('W06')
  })
})

describe('the codes that are deliberately not emitted', () => {
  // E02, E07 and E16 check a maintainer's source tree, not a feed; W01 duplicates a parser warning. They keep
  // their numbers so nothing shifts, and this is the test that says so out loud.
  it('never emits E02, E07, E16 or W01', () => {
    const everything = codes(
      source({ featuredApps: ['com.nope.app'], tintColor: '#fff' }),
      [app({ category: 'nope' as never, versions: [] }), app()],
      [news({ appID: 'com.nope.app' }), news()]
    )
    for (const code of ['E02', 'E07', 'E16', 'W01']) {
      expect(everything, code).not.toContain(code)
    }
  })
})

describe('diagnostics carry a usable path', () => {
  it('points at the version that is wrong', () => {
    const versions = [version(), version({ minOSVersion: 'nonsense' })]
    const diagnostic = validateSource(source(), [app({ versions })]).find((entry) => entry.code === 'E17')
    expect(diagnostic?.path).toBe('/apps/0/versions/1/minOSVersion')
  })
})
