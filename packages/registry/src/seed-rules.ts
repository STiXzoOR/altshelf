/**
 * How a row of the source-landscape research table becomes a registry entry.
 *
 * These are the rules of spec §5.3, extracted from the generator so they can be tested one at a time. The generator
 * runs once; these decide what 287 permanent public URLs are called, so they are worth more than a script.
 *
 * The bias throughout is conservative in one direction and generous in the other: trust is withheld unless the
 * source is first-party, and flags are applied on any hint, because `docs/patterns/registry.md` names under-flagging
 * as the failure that matters — the notice dialog is what a visitor gets instead of a surprise.
 */
import { slugify } from '@altshelf/core/source-id'
import type { Flag, Origin, Trust } from './schema.ts'

export interface SeedRow {
  name: string
  url: string
}

/** Turns a host into slug shape: `repo.owo.network` becomes `repo-owo-network`. */
function hostSlug(url: string): string {
  try {
    return slugify(new URL(url).hostname.replace(/^www\./, ''))
  } catch {
    return ''
  }
}

/**
 * The name's slug, but only when enough of the name survived it.
 *
 * `slugify` strips what it cannot transliterate, and a stylised name degrades rather than disappearing. The seven
 * mathematical-alphanumeric names in the research table survive as things like `7-vip` — a valid slug that nothing
 * downstream would reject, carrying almost none of the name it came from, about to become a permanent public URL.
 * Requiring half the name to survive sends those to the host instead.
 */
function nameSlug(name: string): string {
  const slug = slugify(name)
  const nameCharacters = [...name.replaceAll(/\s+/gu, '')].length
  const kept = slug.replaceAll('-', '').length

  if (slug.length < 3 || nameCharacters === 0) {
    return ''
  }
  return kept / nameCharacters >= 0.5 ? slug : ''
}

/**
 * A slug is a public URL segment and therefore permanent.
 *
 * Name first, because `utm` reads better than `alt-getutm-app`. Host second, because 56 rows have no name at all
 * and 7 more are stylised Unicode that would otherwise leave a slug carrying almost none of the name — see
 * `nameSlug`. On a collision the host distinguishes them, never a counter: `quantum-source-2` tells a visitor nothing and would renumber if
 * the table were ever reordered.
 */
export function slugFor(row: SeedRow, taken: ReadonlySet<string>): string {
  const host = hostSlug(row.url)
  const base = nameSlug(row.name) || host || 'source'

  if (!taken.has(base)) {
    return base
  }

  // The host's most distinctive label first — `gablilli` out of `gablilli.github.io`, not `github`.
  const parts = host.split('-').filter((part) => !['com', 'org', 'net', 'io', 'app', 'dev', 'xyz'].includes(part))
  for (const part of [...parts, ...host.split('-')]) {
    const candidate = `${base}-${part}`
    if (!taken.has(candidate)) {
      return candidate
    }
  }

  // Only reached when the base and every host label are already taken, which the corpus does not contain but a
  // future edit could. Deterministic, and still not a bare counter.
  let widened = `${base}-${host}`
  while (taken.has(widened)) {
    widened = `${widened}-x`
  }
  return widened
}

/** The research table's shorthand, mapped onto the enum ADR 0029 settled. */
const ORIGIN_BY_TOKEN: Record<string, Origin> = {
  'alt-classic-trusted': 'altstore-classic-trusted',
  'alt-pal-collections': 'altstore-pal-collections',
  'alt-pal-trusted': 'altstore-pal-trusted',
  'altsource-viewer': 'altsource-viewer',
  'altstore.io': 'altstore-io',
  awesome: 'awesome-altstore',
  explore: 'explore-directory',
  idevicecentral: 'idevicecentral',
  ipasearch: 'ipasearch',
  'luh-99': 'luh-99',
  onejailbreak: 'onejailbreak',
  'sidestore-default': 'sidestore-default',
  'sidestore-docs': 'sidestore-docs',
  zeejb: 'zeejb'
}

/**
 * Reads the table's origin column.
 *
 * Tokens carry a bracketed note — `ipasearch[community]` — which is the directory's own categorisation and not
 * ours, so it is stripped. `seed` is always added: where a source was found and how it got into this repository
 * are two different facts and both are worth keeping.
 */
export function originsFor(column: string): Origin[] {
  const found = new Set<Origin>(['seed'])
  for (const raw of column.split(',')) {
    const token = raw.replaceAll(/\[.*?\]/g, '').trim()
    const mapped = Object.hasOwn(ORIGIN_BY_TOKEN, token) ? ORIGIN_BY_TOKEN[token] : undefined
    if (mapped !== undefined) {
      found.add(mapped)
    }
  }
  return [...found]
}

/**
 * Reads the table's "NSFW / piracy" column.
 *
 * Keyword matching, deliberately generous. A false positive costs a visitor one dismissible dialog; a false
 * negative is the surprise the dialog exists to prevent.
 */
export function flagsFor(column: string): Flag[] {
  const text = column.toLowerCase()
  const flags: Flag[] = []

  // `nsfw:false` is the table recording that the *feed* claims it is not adult, which is a claim and not a flag.
  const adult = /\badult\b|javdb|\bnsfw\b/.test(text) && !text.includes('nsfw:false')
  if (adult) {
    flags.push('nsfw')
  }
  if (/piracy|cracked|hacked|tweak|\+\+/.test(text)) {
    flags.push('tweaked')
  }
  if (/jailbreak|trollstore/.test(text)) {
    flags.push('jailbreak')
  }

  return flags
}

/** The two first-party projects, by the hosts they actually publish from. */
const OFFICIAL_HOSTS = new Set(['apps.altstore.io', 'cdn.altstore.io', 'sidestore.io', 'apps.sidestore.io'])

/**
 * Trust is the reviewer's (spec §5.1), and the table is not a reviewer.
 *
 * Everything seeds as `unverified` except the two projects whose own hosts identify them. Nothing in the research
 * establishes that any other source is published by the app's own developer, and a badge shown wrongly is much
 * harder to take back than one granted late.
 */
export function trustFor(_name: string, url: string): Trust {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    return OFFICIAL_HOSTS.has(host) ? 'official' : 'unverified'
  } catch {
    return 'unverified'
  }
}
