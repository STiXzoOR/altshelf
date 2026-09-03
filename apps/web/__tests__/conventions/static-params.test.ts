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

describe('parameters are not enumerated at build', () => {
  it('finds the routes it guards', () => {
    expect(routes.length).toBeGreaterThan(0)
  })

  it('has no route exporting generateStaticParams', () => {
    // An export rather than the word: a page explaining in a comment why it has none would otherwise fail this.
    const exported = /export\s+(?:async\s+)?(?:function|const)\s+generateStaticParams/
    const offenders = routes.filter((route) => exported.test(readFileSync(join(web, route), 'utf8')))

    expect(offenders).toEqual([])
  })
})
