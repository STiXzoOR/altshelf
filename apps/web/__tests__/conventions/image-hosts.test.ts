import { matchRemotePattern } from 'next/dist/shared/lib/match-remote-pattern'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { IMAGE_PATTERNS, isOptimisableImage } from '../../lib/image-hosts.ts'
import nextConfig from '../../next.config.ts'
import { coverageOf, fileFrom, PATTERN_LIMIT, patternsFrom } from '../../scripts/sync-image-hosts.ts'

/**
 * `next/image` optimises only what `remotePatterns` names, and the alternative — `hostname: '**'` — makes
 * `/_next/image` an image proxy anybody can point at anything, through our domain and on our transform budget.
 *
 * The allowlist is ranked by the catalogue's own artwork. The catalogue is not in the repository, so nothing here can
 * say that the committed list is still the best one. These hold what can be held without it: how the ranking works, on
 * a few rows, and what no committed list may be. More than fifty entries is a fatal config error, and one that shows
 * only on the deploy.
 */
const root = join(import.meta.dirname, '../../')

const icon = (url: string) => ({ url, weight: 1 })
const screenshot = (url: string) => ({ url, weight: 1 / 3 })

describe('the ranking of the hosts', () => {
  it('puts the host of the most artwork first, and a name before another where they draw', () => {
    expect(
      patternsFrom([
        icon('https://b.example/1.png'),
        icon('https://a.example/1.png'),
        icon('https://most.example/1.png'),
        icon('https://most.example/2.png')
      ])
    ).toEqual(['most.example', 'a.example', 'b.example'])
  })

  it('counts three screenshots as much as one icon', () => {
    const shots = [1, 2, 3].map((index) => screenshot(`https://shots.example/${index}.png`))

    expect(patternsFrom([...shots, icon('https://icons.example/1.png')])).toEqual(['icons.example', 'shots.example'])
    expect(
      patternsFrom([...shots, screenshot('https://shots.example/4.png'), icon('https://icons.example/1.png')])
    ).toEqual(['shots.example', 'icons.example'])
  })

  it('makes one of the hosts under one domain, and keeps the domain itself apart, which a wildcard does not cover', () => {
    expect(
      patternsFrom([
        icon('https://is1-ssl.mzstatic.com/1.png'),
        icon('https://is2-ssl.mzstatic.com/1.png'),
        icon('https://someone.github.io/1.png'),
        icon('https://sidestore.io/1.png'),
        icon('https://sidestore.io/2.png'),
        icon('https://sidestore.io/3.png')
      ])
    ).toEqual(['sidestore.io', '**.mzstatic.com', '**.github.io'])
  })

  it('never makes one of a whole country’s registrar', () => {
    expect(patternsFrom([icon('https://loja.com.br/1.png'), icon('https://cdn.shop.co.uk/1.png')])).toEqual([
      '**.shop.co.uk',
      'loja.com.br'
    ])
  })

  it('leaves out what the image route refuses anyway: no https, a port, a query, no address', () => {
    expect(
      patternsFrom([
        icon('http://a.example/1.png'),
        icon('https://b.example:8443/1.png'),
        icon('https://c.example/1.png?raw=true'),
        icon('icons/1.png'),
        icon('')
      ])
    ).toEqual([])
  })

  it('leaves out a host that fetches whatever address it is given', () => {
    expect(patternsFrom([icon('https://external-content.duckduckgo.com/iu/?u=https://example.com/1.png')])).toEqual([])
  })

  it.each([
    'workers.dev',
    'pages.dev',
    'vercel.app',
    'netlify.app',
    'cloudfront.net',
    'web.app',
    'firebaseapp.com',
    'b-cdn.net',
    'herokuapp.com',
    'onrender.com',
    'fly.dev'
  ])('leaves out %s, where anybody can run a server that answers with anything', (domain) => {
    expect(patternsFrom([icon(`https://shop.${domain}/1.png`), icon(`https://${domain}/1.png`)])).toEqual([])
    expect(IMAGE_PATTERNS.filter((pattern) => pattern.endsWith(domain))).toEqual([])
  })

  it('leaves out a host that answers a browser and refuses the image route, where no reader would get the picture', () => {
    expect(patternsFrom([icon('https://fastsign.dev/tg-icon/1.png')])).toEqual([])
  })

  it('stops at the limit Next enforces', () => {
    const many = Array.from({ length: 80 }, (_, index) => icon(`https://host${index}.example/1.png`))

    expect(patternsFrom(many)).toHaveLength(PATTERN_LIMIT)
  })

  it('says how much of the artwork a list covers', () => {
    const artwork = ['a.example', 'a.example', 'x.b.example', 'b.example'].map((host) => icon(`https://${host}/1.png`))

    expect(coverageOf(['a.example', '**.b.example'], artwork)).toBe(0.75)
    expect(coverageOf([], [])).toBe(1)
  })
})

describe('the committed allowlist', () => {
  it('is the generated file, with nothing edited by hand', () => {
    expect(readFileSync(join(root, 'lib/image-hosts.ts'), 'utf8')).toBe(fileFrom(IMAGE_PATTERNS))
  })

  it('has something in it, once each, and stays within the limit Next enforces', () => {
    expect(IMAGE_PATTERNS.length).toBeGreaterThan(0)
    expect(new Set(IMAGE_PATTERNS).size).toBe(IMAGE_PATTERNS.length)
    expect(IMAGE_PATTERNS.length).toBeLessThanOrEqual(PATTERN_LIMIT)
  })

  it.each(IMAGE_PATTERNS)('%s names somebody’s domain, and not everybody’s', (pattern) => {
    // One wildcard at the front, then a name and what it is registered under.
    expect(pattern).toMatch(/^(?:\*\*\.)?(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]+$/)
    expect(pattern).not.toMatch(/^(?:\*\*\.)?(?:ac|co|com|edu|gov|net|org)\.[a-z]{2}$/)
    expect(pattern).not.toMatch(/(?:^|\.)duckduckgo\.com$/)
  })
})

describe('whether a picture goes through the image route', () => {
  it('does from a host on the list, including under a subdomain', () => {
    expect(isOptimisableImage('https://raw.githubusercontent.com/x/y/icon.png')).toBe(true)
    expect(isOptimisableImage('https://someone.github.io/repo/icon.png')).toBe(true)
  })

  it('does not from anywhere else, and is passed through untouched rather than refused', () => {
    // `next/image` throws on a host it was not configured for, and a source page that throws is worse than one with
    // an unoptimised icon.
    expect(isOptimisableImage('https://cdn.unknown.invalid/icon.png')).toBe(false)
    expect(isOptimisableImage('not a url')).toBe(false)
    expect(isOptimisableImage(undefined)).toBe(false)
  })

  it('does not where the route would refuse the address, whoever’s host it is', () => {
    expect(isOptimisableImage('http://raw.githubusercontent.com/x/y/icon.png')).toBe(false)
    expect(isOptimisableImage('https://raw.githubusercontent.com:8443/x/y/icon.png')).toBe(false)
  })

  it('does not with a query, because each one would buy the same picture again', () => {
    expect(isOptimisableImage('https://raw.githubusercontent.com/x/y/icon.png?n=1')).toBe(false)
  })

  // By the function the route itself asks, so that a page and the route never disagree about an address.
  it.each([
    'https://raw.githubusercontent.com/x/y/icon.png',
    'https://raw.githubusercontent.com/x/y/icon.png?n=1',
    'https://raw.githubusercontent.com/x/.y/icon.png',
    'https://github.com/x/y/raw/main/icon.png?raw=true',
    'http://raw.githubusercontent.com/x/y/icon.png',
    'https://raw.githubusercontent.com:8443/x/y/icon.png',
    'https://cdn.unknown.invalid/icon.png'
  ])('is what the route itself says of %s', (address) => {
    const patterns = nextConfig.images?.remotePatterns ?? []
    const isAllowed = patterns.some(
      (pattern) => !(pattern instanceof URL) && matchRemotePattern(pattern, new URL(address))
    )

    expect(patterns).toHaveLength(IMAGE_PATTERNS.length)
    expect(isAllowed).toBe(address === 'https://raw.githubusercontent.com/x/y/icon.png' || address.includes('/.y/'))
    expect(isOptimisableImage(address)).toBe(isAllowed)
  })
})

describe('the widths of the image route', () => {
  it('end at 2048, because the next one costs the most and no picture on a page needs it', () => {
    expect(Math.max(...(nextConfig.images?.deviceSizes ?? [3840]))).toBe(2048)
  })
})
