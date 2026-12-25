import { describe, expect, it } from 'vitest'
import { addressesOf, addressIn } from '@/i18n/offered'
import { routing } from '@/i18n/routing'

/** The pages whose words are the site's own, which each language has at an address of its own. */
const OURS = [
  '/',
  '/apps',
  '/games',
  '/games/sources',
  '/games/emulators',
  '/games/recent/2',
  '/categories/utilities',
  '/categories/utilities/name',
  '/catalogue',
  '/catalogue/recent',
  '/sources',
  '/search',
  '/news',
  '/about',
  '/guide',
  '/status'
]

/** The pages that are a publisher's words, which nobody translates. */
const PUBLISHERS = [
  '/apps/com.rileytestut.Delta',
  '/apps/com.rileytestut.Delta/versions',
  '/sources/stix',
  '/sources/stix/apps',
  '/sources/stix/news',
  '/sources/stix/apps/com.rileytestut.Delta',
  '/sources/stix/apps/com.rileytestut.Delta/versions',
  '/news/stix/v1%2F2%20beta'
]

describe('the address a search engine is given', () => {
  it.each(OURS)('is one in each language for %s', (path) => {
    const bare = path === '/' ? '' : path

    expect(addressesOf(path)).toEqual({
      'en-GB': path,
      de: `/de${bare}`,
      el: `/el${bare}`,
      es: `/es${bare}`,
      fr: `/fr${bare}`,
      'pt-BR': `/pt-BR${bare}`
    })
    expect(addressIn('pt-BR', path)).toBe(`/pt-BR${bare}`)
    expect(addressIn('en-GB', path)).toBe(path)
  })

  it.each(PUBLISHERS)('is the English one in every language for %s', (path) => {
    expect(addressesOf(path)).toEqual({ 'en-GB': path })
    for (const locale of routing.locales) {
      expect(addressIn(locale, path)).toBe(path)
    }
  })

  it('is not announced in a header: next-intl’s own would name every language on every page', () => {
    expect(routing.alternateLinks).toBe(false)
  })
})
