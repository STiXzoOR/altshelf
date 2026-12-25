import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RootLayout, { metadata, viewport } from '@/app/[locale]/layout'
import { PREFERENCE_SCRIPT_ID } from '@/modules/shell/preference-script'
import { stubMatchMediaAtWidth } from '../helpers/match-media'

// Get asks for the page again once it has remembered a store, and only a mounted app has a router.
vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh: () => undefined })
}))

const shell = async () =>
  render(await RootLayout({ children: <main id='main'>content</main>, params: Promise.resolve({ locale: 'en-GB' }) }))

beforeEach(() => {
  // next-themes reads `(prefers-color-scheme: dark)` on mount and jsdom ships no `matchMedia` at all.
  stubMatchMediaAtWidth(1280)
})

/** The desktop's device class, as `globals.css` declares it. */
const DESKTOP = '(width >= 1000px) and (hover: hover) and (pointer: fine)'

describe('the root shell', () => {
  it('puts the skip link first, so a keyboard reader never tabs the whole navigation', async () => {
    const focusable = (await shell()).container.querySelectorAll('a[href], button, input, [tabindex]')

    expect(focusable[0]).toHaveAttribute('href', '#main')
  })

  it('names the skip link for what it skips to', async () => {
    await shell()
    expect(screen.getByRole('link', { name: 'Skip to content' })).toBeInTheDocument()
  })

  // React 19 merges `html`, `head` and `body` into the real document rather than nesting them in the container,
  // which is also where a browser ends up, so these two read the document itself.
  it('mounts the bot-protection client only where its challenge script exists, which is Vercel', () => {
    // Off Vercel the client holds every protected request for a script that is a 404, and a submission never
    // leaves the page. The guard is a build-time switch, so the file is the honest place to assert it.
    const source = readFileSync(join(import.meta.dirname, '../../app/[locale]/layout.tsx'), 'utf8')
    expect(source).toMatch(/process\.env\.VERCEL === '1' \? \(\s*<BotIdClient/)
  })

  it('protects the directory, where the submit action posts from now that the form is a dialog there (2026-09-07)', () => {
    const source = readFileSync(join(import.meta.dirname, '../../app/[locale]/layout.tsx'), 'utf8')

    expect(source).toMatch(/path: '\/sources', method: 'POST'/)
    expect(source).toMatch(/path: '\/\*\/sources', method: 'POST'/)
    expect(source).not.toMatch(/path: '\/submit'/)
  })

  it('carries the preference script in the head', async () => {
    await shell()
    expect(document.head.querySelector(`script#${PREFERENCE_SCRIPT_ID}`)).not.toBeNull()
  })

  it('carries the script that marks a broken picture in the head', async () => {
    await shell()
    expect(document.head.querySelector('script#altshelf-broken-pictures')).not.toBeNull()
  })

  it('serves the safe defaults rather than waiting for the script to add them', async () => {
    await shell()

    // `Sensitive` blurs on the attribute being present, so an absent one is unblurred artwork. A reader with
    // JavaScript off must still get the blur; the script narrows a stored preference, it does not establish this.
    expect(document.documentElement).toHaveAttribute('data-nsfw', 'blur')
    // The store is a cookie the server reads (ADR 0043), so the document carries nothing about it.
    expect(document.documentElement).not.toHaveAttribute('data-store')
  })

  it('sets lang from the request locale rather than a literal', async () => {
    await shell()
    expect(document.documentElement).toHaveAttribute('lang', 'en-GB')
  })

  it('refuses a locale it does not serve', async () => {
    // `notFound()` throws, which is how a bad prefix becomes a 404 rather than an English page under /xx/.
    await expect(RootLayout({ children: null, params: Promise.resolve({ locale: 'xx' }) })).rejects.toThrow()
  })

  it('titles the shelf and says what it is', () => {
    expect(metadata.title).toEqual({ default: 'AltShelf', template: '%s · AltShelf' })
    expect(metadata.description).toBeTruthy()
  })

  it('colours the browser’s bars as the page’s ground in each scheme', () => {
    expect(viewport.themeColor).toEqual([
      { media: '(prefers-color-scheme: light)', color: '#f5f5f7' },
      { media: `(prefers-color-scheme: dark) and ${DESKTOP}`, color: '#151515' },
      { media: '(prefers-color-scheme: dark)', color: '#000000' }
    ])
  })

  it('asks for a desktop as the stylesheet does, whose dark page is the one that is not black', () => {
    const stylesheet = readFileSync(join(import.meta.dirname, '../../../../packages/ui/src/styles/globals.css'), 'utf8')

    expect(/@custom-variant desktop \{\s*@media ([^{]+?) \{/.exec(stylesheet)?.[1]).toBe(DESKTOP)
  })

  it('reaches every edge of the screen', () => {
    expect(viewport.viewportFit).toBe('cover')
  })

  it('leaves the status bar to iOS once installed, so the clock reads in both schemes', () => {
    // `black-translucent` would draw white words over the page, whose light ground is nearly white.
    expect(metadata.appleWebApp).toEqual({ capable: true, title: 'AltShelf', statusBarStyle: 'default' })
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
