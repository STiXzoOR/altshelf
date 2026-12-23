import { describe, expect, it } from 'vitest'
import { LABELS } from '@altshelf/constants/labels'
import { labelWordsOf } from '@/modules/shell/labels'
import de from '../../../messages/de.json' with { type: 'json' }
import en from '../../../messages/en-GB.json' with { type: 'json' }

/** The namespace's translator, which answers with the key when the catalogue lacks it, as `next-intl` does. */
const wordsIn = (catalogue: Record<string, string>) => labelWordsOf((key) => catalogue[key] ?? `labels.${key}`)

describe('labelWordsOf', () => {
  it('words every label', () => {
    expect(wordsIn(en.labels)).toEqual({
      mature: 'Mature',
      tweaked: 'Tweaked build',
      jailbreak: 'Needs a jailbreak',
      beta: 'Beta',
      'pal-only': 'AltStore PAL only',
      patreon: 'Patreon'
    })
  })

  it('has German for every label', () => {
    const words = wordsIn(de.labels)

    expect(Object.keys(words).toSorted()).toEqual(LABELS.toSorted())
    for (const label of LABELS) {
      expect(words[label], label).not.toMatch(/^labels\./)
    }
  })
})
