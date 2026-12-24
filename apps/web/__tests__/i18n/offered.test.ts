import { describe, expect, it } from 'vitest'
import { isComplete, OFFERED_LOCALES } from '@/i18n/offered'
import { routing } from '@/i18n/routing'
import german from '../../messages/de.json' with { type: 'json' }
import english from '../../messages/en-GB.json' with { type: 'json' }

const ENGLISH = { nav: { apps: 'Apps', sources: 'Sources' }, about: { title: 'About' } }

describe('a translation is offered to search engines once it is whole', () => {
  it('has every word the default has', () => {
    expect(isComplete(ENGLISH, { nav: { apps: 'Apps', sources: 'Quellen' }, about: { title: 'Über' } })).toBe(true)
  })

  it.each([
    ['a word', { nav: { apps: 'Apps' }, about: { title: 'Über' } }],
    ['a namespace', { nav: { apps: 'Apps', sources: 'Quellen' } }],
    ['nothing in place of a word', { nav: { apps: 'Apps', sources: '' }, about: { title: 'Über' } }]
  ])('is not, with %s missing', (_what, translation) => {
    expect(isComplete(ENGLISH, translation)).toBe(false)
  })

  it('offers the default always, and German from the day its catalogue is whole', () => {
    expect(OFFERED_LOCALES).toEqual(isComplete(english, german) ? ['en-GB', 'de'] : ['en-GB'])
  })

  it('leaves the announcing to the sitemap: next-intl’s own header would name every language there is', () => {
    expect(routing.alternateLinks).toBe(false)
  })
})
