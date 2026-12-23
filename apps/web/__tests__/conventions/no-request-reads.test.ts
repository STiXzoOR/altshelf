import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

/**
 * A page depends on its address alone (ADR 0048).
 *
 * The edge keeps one copy of a response per address and hands it to everybody. A page that read the request — a cookie,
 * a header — would be kept as one reader's and served to the next. The store and the locale are in the path instead.
 */
const web = join(import.meta.dirname, '../..')

/** What a page is made of: the routes, and everything they compose. Server actions answer one reader and are not kept. */
const sources = globSync(
  ['app/**/*.{ts,tsx}', 'modules/**/*.{ts,tsx}', 'components/**/*.{ts,tsx}', 'data/**/*.ts', 'i18n/**/*.ts'],
  {
    cwd: web
  }
)

describe('a page depends on its address alone', () => {
  it('finds the pages it guards', () => {
    expect(
      sources.filter((file) => file.startsWith('app/[locale]/[store]/') && file.endsWith('page.tsx')).length
    ).toBeGreaterThan(10)
  })

  it('no page under [store] reads cookies() or headers()', () => {
    const offenders = sources.filter((file) =>
      /from 'next\/headers'|from "next\/headers"/.test(readFileSync(join(web, file), 'utf8'))
    )

    expect(offenders).toEqual([])
  })

  it('every page is under [store], so the cookie cannot be forgotten', () => {
    const outside = globSync(['app/**/page.tsx'], { cwd: web }).filter(
      (file) => !file.startsWith('app/[locale]/[store]/')
    )

    expect(outside).toEqual([])
  })

  it('every page that translates says its locale first, because the fallback is a request header', () => {
    // `getTranslations` asks `headers()` for the locale unless `setRequestLocale` was called in the same render, and
    // a page's metadata is a render of its own.
    const pages = sources.filter((file) => /^app\/\[locale\]\/.*\/(page|opengraph-image)\.tsx$/.test(file))
    const offenders = pages.filter((file) => {
      const [, ...renders] = readFileSync(join(web, file), 'utf8').split(/^export (?:default )?async function /m)

      return renders.some((body) => {
        const reads = body.search(/await (getTranslations|getFormatter|getLocale|getMessages)\(/)
        const says = body.indexOf('setRequestLocale(')
        return reads !== -1 && (says === -1 || says > reads)
      })
    })

    expect(offenders).toEqual([])
  })
})
