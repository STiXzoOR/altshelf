import { describe, expect, it } from 'vitest'
import { mergeCatalogues } from '../../i18n/catalogue.ts'
import german from '../../messages/de.json' with { type: 'json' }
import english from '../../messages/en-GB.json' with { type: 'json' }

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

describe('the German catalogue', () => {
  const translated: Readonly<Record<string, Readonly<Record<string, string>>>> = german

  it('has every word that English has', () => {
    const missing = Object.entries(english).flatMap(([namespace, words]) =>
      Object.keys(words)
        .filter((key) => (translated[namespace]?.[key] ?? '') === '')
        .map((key) => `${namespace}.${key}`)
    )

    expect(missing).toEqual([])
  })

  it('has no word that English has not', () => {
    const catalogue: Readonly<Record<string, Readonly<Record<string, string>>>> = english
    const extra = Object.entries(translated).flatMap(([namespace, words]) =>
      Object.keys(words)
        .filter((key) => catalogue[namespace]?.[key] === undefined)
        .map((key) => `${namespace}.${key}`)
    )

    expect(extra).toEqual([])
  })
})
