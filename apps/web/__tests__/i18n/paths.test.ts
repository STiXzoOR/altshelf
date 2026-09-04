import { describe, expect, it } from 'vitest'
import { localePath } from '@/i18n/paths'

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
