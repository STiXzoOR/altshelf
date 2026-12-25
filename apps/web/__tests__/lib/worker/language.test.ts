import { describe, expect, it } from 'vitest'
import { addressInTheirLanguage } from '@/lib/worker/language'

const at = (path: string) => `https://altshelf.app${path}`

/** `proxy.ts` sends a reader to the address in their language. The worker has to find the same without it. */
describe('an address, for a reader', () => {
  it.each([
    ['of German, without a language', '/', 'de', '/de'],
    ['of German, with a query', '/sources?page=2', 'de', '/de/sources?page=2'],
    // An app may be called something that begins like a language.
    ['of German, that only begins like one', '/demo', 'de', '/de/demo'],
    ['of English, who has just chosen it', '/en-GB/apps?page=2', 'en-GB', '/apps?page=2'],
    ['of English, who has just chosen it on Today', '/en-GB', 'en-GB', '/']
  ])('%s, is the one the site leads them to', (_, asked, language, led) => {
    expect(addressInTheirLanguage(at(asked), language)).toBe(at(led))
  })

  it.each([
    ['that names a language', '/de/apps', 'de'],
    ['that names another than theirs', '/de/apps', 'en-GB'],
    ['of the default language', '/apps', 'en-GB'],
    ['whose language nobody has told', '/', undefined],
    ['of a language that is gone from the site', '/', 'fr-CA']
  ])('%s, is left alone', (_, asked, language) => {
    expect(addressInTheirLanguage(at(asked), language)).toBeUndefined()
  })
})
