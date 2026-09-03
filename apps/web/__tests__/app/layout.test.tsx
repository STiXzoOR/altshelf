import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import RootLayout, { metadata } from '@/app/layout'
import { PREFERENCE_SCRIPT_ID } from '@/modules/shell/preference-script'
import { stubMatchMediaAtWidth } from '../helpers/match-media'

const shell = () => render(RootLayout({ children: <main id='main'>content</main>, params: Promise.resolve({}) }))

beforeEach(() => {
  // next-themes reads `(prefers-color-scheme: dark)` on mount and jsdom ships no `matchMedia` at all.
  stubMatchMediaAtWidth(1280)
})

describe('the root shell', () => {
  it('puts the skip link first, so a keyboard reader never tabs the whole navigation', () => {
    const focusable = shell().container.querySelectorAll('a[href], button, input, [tabindex]')

    expect(focusable[0]).toHaveAttribute('href', '#main')
  })

  it('names the skip link for what it skips to', () => {
    shell()
    expect(screen.getByRole('link', { name: 'Skip to content' })).toBeInTheDocument()
  })

  // React 19 merges `html`, `head` and `body` into the real document rather than nesting them in the container,
  // which is also where a browser ends up, so these two read the document itself.
  it('carries the preference script in the head', () => {
    shell()
    expect(document.head.querySelector(`script#${PREFERENCE_SCRIPT_ID}`)).not.toBeNull()
  })

  it('serves the safe defaults rather than waiting for the script to add them', () => {
    shell()

    // `Sensitive` blurs on the attribute being present, so an absent one is unblurred artwork. A reader with
    // JavaScript off must still get the blur; the script narrows a stored preference, it does not establish this.
    expect(document.documentElement).toHaveAttribute('data-nsfw', 'blur')
    expect(document.documentElement).toHaveAttribute('data-store', 'all')
  })

  it('declares the document language', () => {
    shell()
    expect(document.documentElement).toHaveAttribute('lang', 'en')
  })

  it('titles the shelf and says what it is', () => {
    expect(metadata.title).toEqual({ default: 'AltShelf', template: '%s · AltShelf' })
    expect(metadata.description).toBeTruthy()
  })
})

describe('where the appearance preference is stored', () => {
  // §7.3 fixes both. A renamed `storageKey` silently forgets every reader's choice, and `attribute` is what the
  // `dark` variant in the token stylesheet keys off — changing it makes the whole dark scheme stop applying, with
  // nothing failing anywhere.
  const provider = readFileSync(join(import.meta.dirname, '../../components/theme-provider.tsx'), 'utf8')

  it('is the class attribute and the theme key, written down rather than defaulted', () => {
    expect(provider).toContain("attribute='class'")
    expect(provider).toContain("storageKey='theme'")
  })
})
