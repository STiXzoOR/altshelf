import { describe, expect, it } from 'vitest'
import { localePath, readerPath } from '@/i18n/paths'

/**
 * The one place a path is prefixed by hand: a form's `action`, which the locale-aware `Link` cannot own. It has to
 * agree with `routing`'s hidden default prefix (§18.1) or a search from a German page lands on the English one.
 */
describe('localePath', () => {
  it('leaves the default locale unprefixed, because its prefix is hidden', () => {
    expect(localePath('en-GB', '/apps')).toBe('/apps')
  })

  it('prefixes every other locale', () => {
    expect(localePath('de', '/apps')).toBe('/de/apps')
    expect(localePath('de', '/sources/stix/apps')).toBe('/de/sources/stix/apps')
  })
})

/** The store is a segment between the locale and the page that only the server sees (ADR 0048). */
describe('readerPath', () => {
  it('takes the store out of the path the server renders at, so its markup says what the browser will', () => {
    expect(readerPath('/pal/apps')).toBe('/apps')
    expect(readerPath('/all/sources/stix/apps')).toBe('/sources/stix/apps')
    expect(readerPath('/feather')).toBe('/')
  })

  it('takes out the folder of a crawler’s page too, which is no part of any address (ADR 0052)', () => {
    expect(readerPath('/all/crawled/apps/com.a')).toBe('/apps/com.a')
    expect(readerPath('/all/crawled/sources/stix/news')).toBe('/sources/stix/news')
    // A source may be called that.
    expect(readerPath('/all/sources/crawled')).toBe('/sources/crawled')
  })

  it("leaves the reader's own address alone", () => {
    expect(readerPath('/')).toBe('/')
    expect(readerPath('/apps')).toBe('/apps')
    expect(readerPath('/sources/pal')).toBe('/sources/pal')
  })
})
