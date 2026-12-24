import { describe, expect, it } from 'vitest'
import { addressInTheirLanguage } from '@/lib/worker/language'

const at = (path: string) => `https://altshelf.app${path}`
const offline = (lang: string) => `<!DOCTYPE html><html data-dpl-id="run-1" lang="${lang}" class="x"><body lang="fr">`

/** `proxy.ts` sends a German reader from `/` to `/de`. The worker has to find the same without it. */
describe('an address without a language, for a reader the site answers in German', () => {
  it('is the German one', () => {
    expect(addressInTheirLanguage(at('/'), offline('de'), [at('/de')])).toBe(at('/de'))
    expect(addressInTheirLanguage(at('/sources?page=2'), offline('de'), [])).toBe(at('/de/sources?page=2'))
  })

  it('is left alone where it names a language already', () => {
    expect(addressInTheirLanguage(at('/de/apps'), offline('de'), [])).toBeUndefined()
    expect(addressInTheirLanguage(at('/en-GB/apps'), offline('de'), [])).toBeUndefined()
  })

  it('is left alone once the site has answered one like it with a page: they read it in English since', () => {
    expect(addressInTheirLanguage(at('/'), offline('de'), [at('/de'), at('/apps')])).toBeUndefined()
    // An app may be called something that begins like a language.
    expect(addressInTheirLanguage(at('/'), offline('de'), [at('/demo')])).toBeUndefined()
  })
})

it.each([
  ['English', offline('en-GB')],
  ['a language we do not have', offline('fr')],
  ['none', '<html><body>']
])('an address without a language is left alone for a reader the site answers in %s', (_, page) => {
  expect(addressInTheirLanguage(at('/'), page, [at('/de')])).toBeUndefined()
})
