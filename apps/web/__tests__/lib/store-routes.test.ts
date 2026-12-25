import { buildCustomRoute } from 'next/dist/lib/build-custom-route'
import { describe, expect, it } from 'vitest'
import { routing } from '@/i18n/routing'
import { HOME_REWRITES, STORE_REWRITES } from '@/lib/store-routes'

/**
 * The router asks for a page's update at the page's own address with a header, and Vercel turns the header into the end
 * of the path: `/apps.rsc`, `/apps.segments/_tree.segment.rsc`. It does so after the rewrites that go before the files
 * and before those that go after them, and lets each of the latter match with such an end and keep it (read from the
 * build's `config.json`). `next start` never does this, so no browser test sees a mistake here.
 */
const ENDS = ['.rsc', '.segments/_tree.segment.rsc']
const ANY_END = String.raw`(\.rsc|\.segments/.+\.segment\.rsc)?`

type StoreRewrite = (typeof STORE_REWRITES)[number]

function matches(rewrite: StoreRewrite, path: string, mayEnd: boolean): boolean {
  const pattern = buildCustomRoute('rewrite', rewrite).regex
  return new RegExp(mayEnd ? pattern.replace(/\$$/, `${ANY_END}$`) : pattern).test(path)
}

/** What Vercel makes of an address the router asks for, for a reader who has chosen no store. */
function vercelsAddress(path: string, end: string): string {
  const before = HOME_REWRITES.find((rewrite) => rewrite.has === undefined && matches(rewrite, path, false))
  if (before !== undefined) {
    return `${before.destination}${end}`
  }
  const asked = `${path === '/' ? '/index' : path}${end}`
  const after = STORE_REWRITES.find((rewrite) => rewrite.has === undefined && matches(rewrite, asked, true))

  return `${after?.destination ?? asked}${end}`
}

describe('what the router asks Vercel for', () => {
  it.each(ENDS)("is the start page's own update, in every language (%s)", (end) => {
    const homes = routing.locales.map((locale) => (locale === routing.defaultLocale ? '/' : `/${locale}`))

    expect(homes.map((home) => vercelsAddress(home, end))).toEqual(
      routing.locales.map((locale) => `/${locale}/all${end}`)
    )
  })

  it.each(ENDS)("is another page's under its own language (%s)", (end) => {
    expect(vercelsAddress('/apps', end)).toBe(`/en-GB/all/:path${end}`)
    expect(vercelsAddress('/de/apps', end)).toBe(`/de/all/:path${end}`)
  })

  it('goes to each store the cookie can name, for the start page as for every other', () => {
    const stores = (rewrites: readonly StoreRewrite[], source: string) =>
      rewrites.filter((rewrite) => rewrite.source === source).map((rewrite) => rewrite.destination.split('/')[2])

    expect(stores(HOME_REWRITES, '/')).toEqual(stores(STORE_REWRITES, '/de'))
    expect(stores(HOME_REWRITES, '/').at(-1)).toBe('all')
  })
})
