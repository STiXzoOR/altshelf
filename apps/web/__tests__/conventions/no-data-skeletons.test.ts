import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

/**
 * Nothing a page reads is slow enough to hide behind a skeleton (ADR 0044, §7.2).
 *
 * The catalogue is a file the deployment carries, and a page's reads cost under three milliseconds. A boundary over
 * one buys nothing and costs the reader a loading state: measured on 2026-09-07, a click painted seventeen
 * skeletons at 121 ms and the page itself at 385 ms, where `apps.apple.com` shows no intermediate state at all.
 * Without the fallback the previous page stays until the next is ready, which is what Apple does.
 */
const web = join(import.meta.dirname, '../..')

describe('no page waits behind a skeleton for its data', () => {
  it('has no loading boundary on any route', () => {
    const boundaries = globSync(['app/**/loading.tsx'], { cwd: web })

    expect(boundaries).toEqual([])
  })

  it('wraps no catalogue read in Suspense', () => {
    // A boundary is still right for something genuinely request-shaped — the address an island reads — so this
    // names the reads rather than the component: a page that awaits the catalogue must not be inside one.
    const offenders = globSync(['app/**/*.tsx', 'modules/**/*.tsx'], { cwd: web }).filter((file) => {
      const source = readFileSync(join(web, file), 'utf8')

      return source.includes('<Suspense') && /await (hub|repository)\(\)/.test(source)
    })

    expect(offenders).toEqual([])
  })
})
