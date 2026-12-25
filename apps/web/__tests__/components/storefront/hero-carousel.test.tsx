import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, DOLPHIN, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { HeroCarousel } from '@/components/storefront/hero-carousel'
import { washTop } from '@/lib/page-top'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** The lead of Apps and of a category: the featured apps as editorial cards, over the page wash. */
const props = {
  listings: [DELTA, DOLPHIN],
  label: 'Featured',
  eyebrowFor: () => 'Featured',
  hrefFor: (bundleId: string) => `/apps/${bundleId}`,
  actionLabel: 'Get',
  labelWords: LABEL_WORDS,
  shelfWords: { previous: 'Scroll back', next: 'Scroll forward' },
  pagesLabel: 'Pages',
  pageLabel: (page: number) => `Page ${page}`
}

beforeEach(() => stubMatchMediaAtWidth(1440))
afterEach(() => vi.unstubAllGlobals())

describe('hero-carousel', () => {
  it('is a strip of editorial cards with the dots, and paints nothing positioned of its own', () => {
    const view = render(<HeroCarousel {...props} />)
    const strip = within(screen.getByRole('group', { name: 'Featured' }))

    expect(strip.getAllByRole('link')).toHaveLength(2)
    // Clear glass: the key colour on a publisher's would vanish.
    expect(strip.getByRole('button', { name: 'Get Delta' })).toHaveClass('material-clear', 'text-white')
    expect(view.container.querySelectorAll('[data-slot="editorial-card"][data-variant="expanded"]')).toHaveLength(2)
    expect(
      within(screen.getByRole('group', { name: 'Pages' }))
        .getAllByRole('button')
        .map((dot) => dot.ariaLabel)
    ).toEqual(['Page 1', 'Page 2'])
    // The wash measures against the chrome's root (`ambient.test.tsx`), so the section must not be its containing block.
    expect(view.container.querySelector('[data-slot="ambient"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="hero-carousel"]')).not.toHaveClass('relative', 'isolate')
  })

  it("washes the page in the same picture as its card, the app's icon, or its first screenshot when it has no icon", () => {
    const bare = { ...DELTA, app: { ...DELTA.app, iconUrl: '' } }
    const view = render(<HeroCarousel {...props} listings={[CLIP, bare]} />)
    const arts = [...view.container.querySelectorAll('[data-slot="ambient-art"]')]

    // A host the optimiser does not know is served as published, so the address is the icon's own.
    expect(arts[0]?.getAttribute('src')).toBe(CLIP.app.iconUrl)
    expect(arts[1]?.getAttribute('src')).toContain(encodeURIComponent(DELTA.app.screenshots?.[0]?.url ?? ''))
  })

  it('gives the page the colour at the top of its first card’s wash', () => {
    const view = render(<HeroCarousel {...props} />)
    const top = washTop({ tint: DELTA.app.tint, hasArt: true })

    expect(view.container.querySelector('style[data-slot="page-top"]')?.textContent).toBe(
      `:root{--page-top:${top.light}}.dark{--page-top:${top.dark}}`
    )
  })

  it('paints nothing for artwork from a flagged source, which is blurred wherever it appears', () => {
    const flagged = { ...DELTA, app: { ...DELTA.app, sensitive: true } }
    const view = render(<HeroCarousel {...props} listings={[flagged, DOLPHIN]} />)

    expect(view.container.querySelectorAll('[data-slot="ambient-layer"]')).toHaveLength(1)
  })

  it('gives an only card the whole width, with its pictures beside its words, and no dots', () => {
    const view = render(<HeroCarousel {...props} listings={[DELTA]} />)
    const list = view.container.querySelector('[data-slot="shelf-list"]')

    expect(list).toHaveClass('shelf-cols-1')
    expect(list).not.toHaveClass('tablet:shelf-cols-2')
    // As low as a card with its words beside its pictures needs, except on a phone, where they are under them.
    expect(view.container.querySelector('[data-slot="editorial-card"]')).toHaveClass(
      'grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)]',
      'h-100',
      'phone:h-122'
    )
    expect(view.container.querySelector('[data-slot="shelf-dots"]')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<HeroCarousel {...props} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
