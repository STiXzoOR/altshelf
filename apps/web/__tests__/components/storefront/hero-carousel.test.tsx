import { act, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, DOLPHIN, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { HeroCarousel } from '@/components/storefront/hero-carousel'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * `apps.apple.com`'s lead: the expanded-media cards as a one-column strip, and the ambient background behind the
 * page's top, read from the Apps and grouping pages' DOM on 2026-09-06.
 */
const props = {
  listings: [DELTA, DOLPHIN],
  label: 'Featured',
  eyebrowFor: () => 'Featured',
  hrefFor: (bundleId: string) => `/apps/${bundleId}`,
  actionLabel: 'View',
  labelWords: LABEL_WORDS
}

const listOf = (container: HTMLElement) => container.querySelector('[data-slot="shelf-list"]') as HTMLElement

beforeEach(() => stubMatchMediaAtWidth(1440))
afterEach(() => vi.unstubAllGlobals())

describe('hero-carousel', () => {
  it('is a one-column strip of hero cards with the dots, and no glow of its own', () => {
    const view = render(<HeroCarousel {...props} />)
    const strip = within(screen.getByRole('group', { name: 'Featured' }))

    expect(strip.getAllByRole('link')).toHaveLength(2)
    expect(view.container.querySelectorAll('[data-slot="editorial-card"]')).toHaveLength(2)
    expect(view.container.querySelector('[data-slot="shelf-dots"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="ambient-glow"]')).toBeNull()
  })

  it("paints the App Store's ambient background behind the page's top, outside the strip and unclipped by the section", () => {
    const view = render(<HeroCarousel {...props} />)
    const ambient = view.container.querySelector('[data-slot="ambient"]')
    const section = view.container.querySelector('[data-slot="hero-carousel"]')

    // The wrapper is the column's whole height with `overflow: hidden`, placed against the page's top — so the
    // section must not be its containing block, and the wrapper must not be inside the strip.
    expect(ambient).toHaveClass(
      'pointer-events-none',
      'absolute',
      'inset-x-0',
      'top-0',
      '-z-10',
      'h-full',
      'overflow-hidden'
    )
    expect(ambient).toHaveAttribute('aria-hidden', 'true')
    expect(ambient?.closest('[data-slot="shelf"]')).toBeNull()
    expect(section).not.toHaveClass('relative', 'isolate')
  })

  it('lays one layer per card, the first active, each the artwork under the veil and the page ground with its overlay', () => {
    const view = render(<HeroCarousel {...props} />)
    const layers = view.container.querySelectorAll<HTMLElement>('[data-slot="ambient-layer"]')

    expect(layers).toHaveLength(2)
    expect(layers[0]).toHaveAttribute('data-active')
    expect(layers[1]).not.toHaveAttribute('data-active')
    // `.container.loaded`: the artwork at a thumbnail's width, blurred and scaled, under the veil and the page ground.
    expect(layers[0]).toHaveClass('ambient-layer')
    const art = layers[0]?.querySelector('[data-slot="ambient-art"]')
    expect(art).toHaveClass('ambient-art')
    expect(art?.getAttribute('src')).toContain(encodeURIComponent(DELTA.app.screenshots?.[0]?.url ?? ''))
    expect(art).toHaveAttribute('sizes', '128px')
    // The first layer is above the fold, so it is not lazy; the second is.
    expect(art).not.toHaveAttribute('loading', 'lazy')
    expect(layers[1]?.querySelector('[data-slot="ambient-art"]')).toHaveAttribute('loading', 'lazy')
    expect(layers[0]?.querySelector('[data-slot="ambient-veil"]')).toHaveClass('ambient-veil')
    // `.overlay`: the same artwork at 250 % from the far corner, desaturated and brightened, blended at .3 when active.
    const overlay = layers[0]?.querySelector('[data-slot="ambient-overlay"]')
    expect(overlay).toHaveClass('ambient-overlay')
    expect(overlay?.querySelector('[data-slot="ambient-overlay-art"]')).toHaveClass('scale-250', 'origin-bottom-right')
  })

  it("takes a card's icon for its layer when the publisher published no screenshot", () => {
    const view = render(<HeroCarousel {...props} listings={[CLIP, DELTA]} />)
    const layers = view.container.querySelectorAll<HTMLElement>('[data-slot="ambient-layer"]')

    // A host the optimiser does not know is served as published, so the address is the icon's own.
    expect(layers[0]?.querySelector('[data-slot="ambient-art"]')?.getAttribute('src')).toBe(CLIP.app.iconUrl)
  })

  it('carries a picture only on the current layer and its neighbours, so a twelve-card strip does not load twelve', () => {
    const twelve = Array.from({ length: 12 }, (_, index) => ({
      ...DELTA,
      app: { ...DELTA.app, bundleId: `com.example.app${index}` }
    }))
    const view = render(<HeroCarousel {...props} listings={twelve} />)
    const pictured = () =>
      [...view.container.querySelectorAll('[data-slot="ambient-layer"]')].map((layer) =>
        layer.querySelector('[data-slot="ambient-art"]') === null ? '.' : 'x'
      )

    expect(pictured().join('')).toBe('xx..........')

    const list = listOf(view.container)
    Object.defineProperty(list, 'clientWidth', { value: 1000, configurable: true })
    Object.defineProperty(list, 'scrollLeft', { value: 5000, configurable: true })
    act(() => {
      list.dispatchEvent(new Event('scroll'))
    })

    expect(pictured().join('')).toBe('....xxx.....')
  })

  it('moves the active layer to the card the strip is on', () => {
    const view = render(<HeroCarousel {...props} />)
    const list = listOf(view.container)
    Object.defineProperty(list, 'clientWidth', { value: 1000, configurable: true })
    Object.defineProperty(list, 'scrollLeft', { value: 1000, configurable: true })

    act(() => {
      list.dispatchEvent(new Event('scroll'))
    })

    const layers = view.container.querySelectorAll('[data-slot="ambient-layer"]')
    expect(layers[0]).not.toHaveAttribute('data-active')
    expect(layers[1]).toHaveAttribute('data-active')
  })

  it('paints nothing for artwork from a flagged source, which is blurred wherever it appears', () => {
    const flagged = { ...DELTA, app: { ...DELTA.app, sensitive: true } }
    const view = render(<HeroCarousel {...props} listings={[flagged, DOLPHIN]} />)
    const layers = view.container.querySelectorAll<HTMLElement>('[data-slot="ambient-layer"]')

    expect(layers[0]?.querySelector('img')).toBeNull()
    expect(layers[1]?.querySelector('[data-slot="ambient-art"]')).not.toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<HeroCarousel {...props} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
