import { describe, expect, it } from 'vitest'
import { mergeCatalogues } from '../../i18n/catalogue.ts'

const ENGLISH = { nav: { apps: 'Apps', sources: 'Sources' }, about: { title: 'About' } }

/** §18.2: a partial catalogue falls back to the default, key by key. */
describe('mergeCatalogues', () => {
  it('takes a key the translation has, and the default for one it has not', () => {
    expect(mergeCatalogues(ENGLISH, { nav: { sources: 'Quellen' } }).nav).toEqual({ apps: 'Apps', sources: 'Quellen' })
  })

  it('keeps a whole namespace the translation does not have', () => {
    expect(mergeCatalogues(ENGLISH, { nav: { sources: 'Quellen' } }).about).toEqual({ title: 'About' })
  })

  it('leaves the default as it was', () => {
    mergeCatalogues(ENGLISH, { nav: { sources: 'Quellen' } })

    expect(ENGLISH.nav.sources).toBe('Sources')
  })
})
