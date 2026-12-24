import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

/**
 * No page enumerates its own parameters. Spec §7.2.
 *
 * The catalogue is tens of thousands of app pages across a few hundred sources, and `generateStaticParams` would
 * ask the build to render all of them — from a database the build would then have to reach, on every deploy,
 * before anything was serving. They render on first request instead and are cached under their tags, so the first
 * request after a deploy is the only cold one.
 *
 * It fails as a slow deploy rather than as an error, which is why it is a test: nobody reviewing a diff notices
 * that a build went from ninety seconds to forty minutes.
 */
const web = join(import.meta.dirname, '../../')

const routes = globSync(['app/**/page.tsx', 'app/**/route.ts', 'app/**/layout.tsx'], { cwd: web })

/**
 * The one route that may enumerate its parameters.
 *
 * The rule below exists because the catalogue is tens of thousands of pages behind a database the build would
 * have to reach. `routing.locales` is a short array of string literals in the repository, so prerendering the
 * shell per locale costs a build nothing and saves every visitor the negotiation.
 */
const THE_LOCALE_SHELL = 'app/[locale]/layout.tsx'

/** And the service worker, whose parameters are its own two files. It is built with the site and reads no catalogue. */
const THE_WORKER = 'app/serwist/[path]/route.ts'

describe('parameters are not enumerated at build', () => {
  it('finds the routes it guards', () => {
    expect(routes.length).toBeGreaterThan(0)
  })

  it('has no route exporting generateStaticParams', () => {
    // An export rather than the word: a page explaining in a comment why it has none would otherwise fail this.
    const exported = /export\s+(?:async\s+)?(?:function|const)\s+generateStaticParams/
    const offenders = routes
      .filter((route) => route !== THE_LOCALE_SHELL && route !== THE_WORKER)
      .filter((route) => exported.test(readFileSync(join(web, route), 'utf8')))

    expect(offenders).toEqual([])
  })

  it('enumerates the locales, and only the locales', () => {
    const source = readFileSync(join(web, THE_LOCALE_SHELL), 'utf8')

    expect(source).toMatch(/generateStaticParams/)
    // Whatever it maps over, it is the routing definition and not a query.
    expect(source).toMatch(/routing\.locales\.map/)
  })
})
