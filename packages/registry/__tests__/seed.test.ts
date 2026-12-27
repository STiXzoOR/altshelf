import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { normalizeSourceId } from '@altshelf/core/source-id'
import { seedFromTable, type SeedResult } from '../scripts/seed-from-table.ts'
import { loadDeclined } from '../src/declined.ts'
import { lintRegistry } from '../src/lint.ts'
import { loadRegistry } from '../src/load.ts'
import type { Flag } from '../src/schema.ts'
import { flagsFor, originsFor, slugFor, trustFor } from '../src/seed-rules.ts'

describe('slugFor', () => {
  it('uses the name when it slugifies to something', () => {
    expect(slugFor({ name: 'UTM', url: 'https://alt.getutm.app' }, new Set())).toBe('utm')
  })

  it('falls back to the host when the row has no name, which 56 of the 287 do not', () => {
    expect(slugFor({ name: '', url: 'https://repo.owo.network/' }, new Set())).toBe('repo-owo-network')
  })

  it('falls back to the host when a stylised name would leave a slug carrying almost none of it', () => {
    expect(slugFor({ name: '𝘐𝘵𝘵𝘻_𝐀7𝐚𝐚 VIP', url: 'https://ittza7aa.com/repo.json' }, new Set())).toBe('ittza7aa-com')
  })

  it('drops a leading www, because it is noise in a public URL', () => {
    expect(slugFor({ name: '', url: 'https://www.example.com/repo.json' }, new Set())).toBe('example-com')
  })

  // A counter would be meaningless to a visitor and would renumber if the table were ever reordered. The host is
  // both stable and informative.
  it('appends a distinguishing host segment on collision, never a counter', () => {
    const taken = new Set(['cypwn-ipa-library'])
    expect(slugFor({ name: 'CyPwn IPA Library', url: 'https://gablilli.github.io/x.json' }, taken)).toBe(
      'cypwn-ipa-library-gablilli'
    )
  })

  it('keeps going past a second collision rather than giving up', () => {
    const taken = new Set(['quantum-source', 'quantum-source-github'])
    expect(slugFor({ name: 'Quantum Source', url: 'https://github.io/a.json' }, taken)).not.toBe('quantum-source')
    expect(taken.has(slugFor({ name: 'Quantum Source', url: 'https://github.io/a.json' }, taken))).toBe(false)
  })

  it('always returns something a URL can carry', () => {
    expect(slugFor({ name: '///', url: 'https://x.example' }, new Set())).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  })
})

describe('originsFor', () => {
  it('maps the table tokens onto the enum', () => {
    expect(originsFor('ipasearch[community], awesome')).toContain('ipasearch')
    expect(originsFor('ipasearch[community], awesome')).toContain('awesome-altstore')
  })

  it('maps every abbreviated first-party list', () => {
    expect(originsFor('alt-classic-trusted')).toContain('altstore-classic-trusted')
    expect(originsFor('alt-pal-trusted')).toContain('altstore-pal-trusted')
    expect(originsFor('alt-pal-collections')).toContain('altstore-pal-collections')
    expect(originsFor('explore')).toContain('explore-directory')
  })

  it('rewrites the dotted directory name, because a dot in an enum value is an escaping problem', () => {
    expect(originsFor('altstore.io')).toContain('altstore-io')
  })

  it('knows no origin by a name that every object has', () => {
    expect(originsFor('constructor, toString, __proto__')).toEqual(originsFor(''))
  })

  it('always records seed, because that is how the entry entered this repository', () => {
    expect(originsFor('ipasearch[-]')).toContain('seed')
  })

  it('never emits a value outside the enum', () => {
    expect(originsFor('some-directory-nobody-listed')).toEqual(['seed'])
  })
})

describe('flagsFor', () => {
  it.each([
    ['PIRACY (cracked App Store apps; mega-source)', 'tweaked'],
    ['PIRACY/tweaks (++)', 'tweaked'],
    ['tweaked Spotify', 'tweaked'],
    ['jailbreak tools (Wayback snapshot)', 'jailbreak'],
    ['jailbreaks/emulators', 'jailbreak'],
    ['ADULT (no nsfw flag)', 'nsfw'],
    ['mixed; includes JavDB (adult)', 'nsfw']
  ])('reads %s as %s', (column, flag) => {
    expect(flagsFor(column)).toContain(flag)
  })

  it('flags nothing when the column says nothing', () => {
    expect(flagsFor('')).toEqual([])
  })

  it('does not read the literal "nsfw:false" as an nsfw flag', () => {
    expect(flagsFor('nsfw:false')).toEqual([])
  })

  it('can read two flags out of one column', () => {
    expect(flagsFor('PIRACY/tweaks; aggregator incl. jailbreaks').toSorted()).toEqual(['jailbreak', 'tweaked'])
  })
})

describe('trustFor', () => {
  // Nothing in the research table is evidence that a source is published by the app's own developer, and §5.1 says
  // trust is the reviewer's. Raising it later is a one-line pull request; lowering it after the site has shown a
  // badge is not.
  it('seeds an ordinary source as unverified', () => {
    expect(trustFor('Some Community Repo', 'https://repo.example')).toBe('unverified')
  })

  it('recognises the two first-party sources as official', () => {
    expect(trustFor('AltStore', 'https://apps.altstore.io')).toBe('official')
    expect(trustFor('SideStore', 'https://sidestore.io/apps.json')).toBe('official')
  })
})

const seed = async (): Promise<SeedResult> =>
  seedFromTable(
    await readFile(
      join(import.meta.dirname, '../../../docs/research/2026-09-02-source-landscape/sources-table.md'),
      'utf8'
    )
  )

// What the generator makes of the research table. It ran once; these hold however many sources are added after it.
describe('the seed', () => {
  it('holds one entry per research row, less the mirror and the HTTP-only source', async () => {
    // 287 rows: one collapses onto another row's normalised id (spec §5.3 says mirrors become one entry), and one
    // serves over plain HTTP, which the registry refuses. Both are accounted for below rather than merely missing.
    const result = await seed()
    expect(result.entries).toHaveLength(285)
    expect(result.collapsed).toHaveLength(1)
    expect(result.rejected).toEqual(['http://blissquake.net/AltStore/source'])
  })

  it('grants trust to nobody the research could not identify as first-party', async () => {
    const granted = (await seed()).entries.filter((entry) => entry.trust !== 'unverified')
    expect(granted.every((entry) => entry.trust === 'official')).toBe(true)
    expect(granted.length).toBeLessThan(5)
  })

  it('flags the sources the research column described', async () => {
    const seeded = await seed()
    const count = (flag: Flag): number => seeded.entries.filter((entry) => entry.flags.includes(flag)).length
    expect(count('tweaked')).toBeGreaterThan(40)
    expect(count('jailbreak')).toBeGreaterThan(5)
    expect(count('nsfw')).toBeGreaterThan(5)
  })
})

// The folder itself. A source is added, flagged, trusted or blocked by a reviewed pull request (ADR 0001), so nothing
// here may depend on how many there are or on a judgement a reviewer is free to change.
describe('the registry', () => {
  it('records the refused HTTP-only source in the declined list, so the crawler stops proposing it', async () => {
    const declined = (await loadDeclined()).map((entry) => entry.id)
    expect(declined).toContain(normalizeSourceId('http://blissquake.net/AltStore/source'))
  })

  it('passes its own lint without touching the network', async () => {
    const report = await lintRegistry(await loadRegistry(), {})
    expect(report.problems).toEqual([])
  })

  // Slugs are permanent public URLs, and a source is removed by blocking it rather than by deleting its file.
  it('still has a page for every source it was seeded with', async () => {
    const slugs = new Set((await loadRegistry()).map((entry) => entry.slug))
    const missing = (await seed()).entries.map((entry) => entry.slug).filter((slug) => !slugs.has(slug))
    expect(missing).toEqual([])
  })

  // A generator whose output depended on iteration order would hand one source another's slug on its next run, so
  // this re-derives every slug from the table and compares it to what is committed.
  it('keeps every seeded URL at the slug the generator derives for it', async () => {
    const derived = new Map((await seed()).entries.map((entry) => [entry.url, entry.slug]))
    const moved = (await loadRegistry()).filter((entry) => (derived.get(entry.url) ?? entry.slug) !== entry.slug)
    expect(moved.map((entry) => entry.slug)).toEqual([])
  })
})
