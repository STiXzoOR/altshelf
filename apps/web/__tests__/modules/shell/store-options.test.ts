import { ContainerIcon, FeatherIcon } from '@hugeicons/core-free-icons'
import { describe, expect, it } from 'vitest'
import { STORE_FILTERS } from '@/modules/shell/preferences'
import { STORE_LINE_KEYS, STORE_WORD_KEYS, storeOptions } from '@/modules/shell/store-options'
import de from '../../../messages/de.json' with { type: 'json' }
import en from '../../../messages/en-GB.json' with { type: 'json' }

const WORDS = {
  all: 'Every store',
  pal: 'PAL',
  classic: 'Classic',
  sidestore: 'SideStore',
  feather: 'Feather',
  livecontainer: 'LiveContainer'
} as const

describe('storeOptions', () => {
  it('offers every store in the switch’s order, in the words it was given', () => {
    const options = storeOptions(WORDS)

    expect(options.map((option) => option.value)).toEqual(STORE_FILTERS)
    expect(options.map((option) => option.label)).toEqual([
      'Every store',
      'PAL',
      'Classic',
      'SideStore',
      'Feather',
      'LiveContainer'
    ])
  })

  it('says every store in the words of a phrase too, for a line that reads "for every store"', () => {
    const options = storeOptions(WORDS, 'every store')

    expect(options.map((option) => option.inPhrase ?? option.label)).toEqual([
      'every store',
      'PAL',
      'Classic',
      'SideStore',
      'Feather',
      'LiveContainer'
    ])
  })

  it('draws a quill for Feather and a container for LiveContainer', () => {
    const icons = new Map(storeOptions(WORDS).map((option) => [option.value, option.icon]))

    expect(icons.get('feather')).toBe(FeatherIcon)
    expect(icons.get('livecontainer')).toBe(ContainerIcon)
  })
})

describe('the words for each store', () => {
  it('capitalise every store where it stands alone, and put it in the case its phrase asks for', () => {
    expect([en.settings.storeAll, en.settings.storeConnective, en.settings.storeAny]).toEqual([
      'Every store',
      'for',
      'every store'
    ])
    expect([de.settings.storeAll, de.settings.storeConnective, de.settings.storeAny]).toEqual([
      'Jeder Store',
      'für',
      'jeden Store'
    ])
  })

  it.each([
    ['en-GB', en.settings],
    ['de', de.settings]
  ] as const)('has a name and a line for every store in %s', (_locale, settings) => {
    for (const store of STORE_FILTERS) {
      expect(settings).toHaveProperty(STORE_WORD_KEYS[store])
      expect(settings).toHaveProperty(STORE_LINE_KEYS[store])
    }
  })
})
