import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, PROVENANCE } from '@altshelf/constants/test-support/catalog'
import { FeatureCard } from '@/components/storefront/feature-card'
import { render } from '../../helpers/render'

/**
 * The Today card. One link over a publisher's screenshot, with the app's own row across the bottom.
 */

describe('feature-card', () => {
  it('is one link over the whole card rather than several inside it', () => {
    const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(view.container.querySelectorAll('button')).toHaveLength(0)
  })

  it('leads with the publisher artwork, at the width it will be painted', () => {
    const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
    const art = view.container.querySelector('[data-slot="feature-card-art"]')

    // The host is one the registry carries, so the optimiser serves it and `sizes` decides which width a phone
    // actually downloads rather than handing every device the 3840px variant.
    expect(art?.getAttribute('src')).toContain(encodeURIComponent(DELTA.app.screenshots?.[0]?.url ?? ''))
    expect(art).toHaveAttribute('sizes')
  })

  it('falls back to the icon when the publisher published no screenshots', () => {
    const view = render(<FeatureCard listing={CLIP} eyebrow='Utilities' actionLabel='View' href='/apps/clip' />)

    expect(view.container.querySelector('[data-slot="feature-card-art"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="app-icon"]')).not.toBeNull()
  })

  it('makes the name the heading and leaves the eyebrow as ordinary text', () => {
    // The eyebrow is the category, which is decoration above the title rather than a level of its own.
    render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' level={3} />)

    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Delta')
    expect(screen.queryByRole('heading', { name: 'Games' })).toBeNull()
  })

  it('carries the stores the switch filters on', () => {
    const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

    expect(view.container.querySelector('[data-slot="feature-card"]')).toHaveAttribute(
      'data-stores',
      'classic sidestore'
    )
  })

  it('has no axe violations', async () => {
    const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /** `apps.apple.com`'s `.today-card` (§20.6). */
  describe('as the Today card', () => {
    it('sets the eyebrow over the title as a small semibold line, not a tab in the corner', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const eyebrow = view.container.querySelector('[data-slot="feature-card-eyebrow"]')

      expect(eyebrow).toHaveClass('text-callout', 'font-semibold', 'uppercase', 'text-white/56')
      expect(eyebrow).not.toHaveClass('absolute', 'bg-tint', 'rounded-br-2xl')
    })

    it("is three by four, capped at 600px, rounded at 17 on the App Store's small shadow", () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const ground = view.container.querySelector('[data-slot="feature-card-ground"]')

      expect(ground).toHaveClass('aspect-3/4', 'max-h-150', 'rounded-xl', 'shadow-sm')
      expect(ground).not.toHaveClass('rounded-2xl', 'dark:shadow-none')
      expect(view.container.querySelector('[data-slot="feature-card"]')).toHaveClass('rounded-xl')
    })

    it('sets the title at the header role and the description at body, in the 16px gutter', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

      expect(view.container.querySelector('[data-slot="feature-card-title"]')).toHaveClass('text-header', 'font-bold')
      expect(view.container.querySelector('[data-slot="feature-card-blurb"]')).toHaveClass(
        'text-body',
        'text-white/56',
        'pt-2'
      )
      expect(view.container.querySelector('[data-slot="feature-card-words"]')).toHaveClass('px-4', 'pb-4')
    })

    it("frosts the card's foot behind the words on the App Store's card material", () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const protection = view.container.querySelector('[data-slot="feature-card-protection"]')

      expect(protection).toHaveClass('bg-black/18', 'backdrop-material-card')
      expect(view.container.querySelector('[data-slot="feature-card-scrim"]')).toBeNull()
    })

    it("keeps the chin at the App Store's 80px on a fifth of black: a 48px icon, the name at title-3, the line at callout", () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const row = view.container.querySelector('[data-slot="feature-card-row"]') as HTMLElement

      expect(row).toHaveClass('h-20', 'bg-black/20', 'px-4', 'gap-4')
      expect(row).not.toHaveClass('backdrop-blur-xl', 'bg-black/15')
      expect(row.querySelector('[data-slot="app-icon"]')).toHaveClass('size-12')
      expect(row.querySelector('[data-slot="feature-card-row-name"]')).toHaveClass('text-title-3', 'font-semibold')
      expect(row.querySelector('[data-slot="feature-card-row-line"]')).toHaveClass('text-callout', 'text-white/56')
      expect(row.querySelector('[data-slot="feature-card-action"]')).toHaveClass('rounded-full', 'bg-white/25', 'h-8')
    })

    it('paints the publisher’s colour as the ground when there is no screenshot, with the icon large on it', () => {
      const view = render(
        <FeatureCard listing={PROVENANCE} eyebrow='Games' actionLabel='View' href='/apps/provenance' />
      )
      const ground = view.container.querySelector('[data-slot="feature-card-ground"]') as HTMLElement

      expect(ground).toHaveClass('bg-tint')
      expect(ground.style.getPropertyValue('--tint')).not.toBe('')
      expect(view.container.querySelector('[data-slot="app-icon"]')).toHaveAttribute('data-size', 'hero')
    })

    it('keeps the publisher’s colour under a screenshot, so the ground never falls back to the key colour', () => {
      // Review pass, 2026-09-04: a source’s Featured card showed teal under a screenshot that had not loaded.
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const ground = view.container.querySelector('[data-slot="feature-card-ground"]') as HTMLElement

      expect(ground.style.getPropertyValue('--tint')).not.toBe('')
    })

    it('sets no colour when the publisher gave none, so the key colour is the ground', () => {
      const view = render(<FeatureCard listing={CLIP} eyebrow='Utilities' actionLabel='View' href='/apps/clip' />)
      const ground = view.container.querySelector('[data-slot="feature-card-ground"]') as HTMLElement

      expect(ground.style.getPropertyValue('--tint')).toBe('')
    })

    it('puts the lockup in the chin across the bottom, with the tile icon and a glass pill', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const row = view.container.querySelector('[data-slot="feature-card-row"]')

      expect(row).toHaveClass('bg-black/20')
      expect(row?.querySelector('[data-slot="app-icon"]')).toHaveAttribute('data-size', 'tile')
      expect(row?.querySelector('[data-slot="feature-card-action"]')).toHaveClass('rounded-full')
    })

    it("lays out as the Apps tab's hero when asked: the column's width and 538px tall from lg, the lockup at 64px", () => {
      // apps.apple.com's expanded-media card: 1100 × 538 at 1440, radius 17 on the medium shadow, the eyebrow over
      // the 34px title, and the lockup at the row's 64px icon.
      const view = render(
        <FeatureCard listing={DELTA} eyebrow='Now available' actionLabel='View' href='/apps/delta' layout='hero' />
      )
      const ground = view.container.querySelector('[data-slot="feature-card-ground"]')
      const eyebrow = view.container.querySelector('[data-slot="feature-card-eyebrow"]')

      // apps.apple.com: 390 × 520 full-bleed and square-cornered on a phone, 554 × 729 on a tablet, 1100 × 538 from lg.
      expect(ground).toHaveClass('aspect-3/4', 'lg:aspect-[1100/538]', 'rounded-none', 'sm:rounded-xl', 'lg:shadow-md')
      // No height cap: the tablet's hero is 554 × 729, taller than a card's 600.
      expect(ground).toHaveClass('max-h-none')
      expect(ground).not.toHaveClass('sm:aspect-4/3', 'rounded-xl', 'lg:max-h-none')
      const words = view.container.querySelector('[data-slot="feature-card-words"]')
      expect(words).toHaveClass('px-5', 'text-center', 'sm:px-9', 'lg:px-10', 'lg:text-start')
      expect(view.container.querySelector('[data-slot="feature-card-action"]')).toHaveClass('h-8.5')
      expect(eyebrow).not.toHaveClass('absolute', 'bg-tint')
      expect(eyebrow).toHaveClass('uppercase', 'text-callout')
      expect(view.container.querySelector('[data-slot="feature-card-title"]')).toHaveClass(
        'text-title-1',
        'lg:text-header'
      )
      expect(view.container.querySelector('[data-slot="feature-card-row"] [data-slot="app-icon"]')).toHaveClass(
        'lg:size-16'
      )
    })

    it('keeps the hero’s pill beside the words and leaves the corner to the dots, and centres the art from lg', () => {
      // apps.apple.com's hero lockup runs icon, words, View from the left and the paging dots sit in the far
      // corner; a pill pushed to the right edge lands under them. A phone screenshot cropped to the hero's shape
      // shows its top third, which is a status bar; the middle is the picture.
      const view = render(
        <FeatureCard listing={DELTA} eyebrow='Now available' actionLabel='View' href='/apps/delta' layout='hero' />
      )

      // A phone keeps the pill at the row's end, where iOS's hero puts it and where there are no dots to meet.
      expect(view.container.querySelector('[data-slot="feature-card-row-words"]')).toHaveClass(
        'flex-1',
        'lg:flex-initial'
      )
      expect(view.container.querySelector('[data-slot="feature-card-art"]')).toHaveClass('lg:object-center')
    })

    it('keeps a flagged source’s screenshot behind the blur a reader lifts', () => {
      const flagged = { ...DELTA, app: { ...DELTA.app, sensitive: true } }
      const view = render(<FeatureCard listing={flagged} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

      expect(view.container.querySelector('[data-slot="sensitive"] [data-slot="feature-card-art"]')).not.toBeNull()
    })

    it("fills its row's height when it is the stretched card of a Today row, as the App Store's first card does", () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' stretch />)

      expect(view.container.querySelector('[data-slot="feature-card"]')).toHaveClass('xl:h-full')
      expect(view.container.querySelector('[data-slot="feature-card-ground"]')).toHaveClass(
        'xl:aspect-auto',
        'xl:h-full',
        'xl:max-h-none'
      )

      const plain = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      expect(plain.container.querySelector('[data-slot="feature-card-ground"]')).not.toHaveClass('xl:aspect-auto')
    })

    it("darkens under the pointer with the App Store's soft-light scrim, and nothing moves under a press", () => {
      // `.hover-wrapper:after`: rgba(51,51,51,.3) in soft-light, 210ms ease-out in, 100 out, on hover-capable
      // pointers only — which Tailwind's `hover:` already is. Nothing scales, nothing lifts (§20.7).
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const ground = view.container.querySelector('[data-slot="feature-card-ground"]')

      expect(ground).toHaveClass(
        'after:mix-blend-soft-light',
        'after:opacity-0',
        'hover:after:opacity-100',
        'after:transition-opacity'
      )
      expect(view.container.querySelector('[data-slot="feature-card-art"]')?.className).not.toMatch(/brightness-95/)
      expect(view.container.querySelector('[data-slot="feature-card"]')).not.toHaveClass(
        'active:scale-95',
        'active:opacity-70'
      )
    })
  })
})
