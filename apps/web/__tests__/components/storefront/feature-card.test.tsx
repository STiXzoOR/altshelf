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

  /** Milestone 4b: the Today card (§19.6). */
  describe('as the Today card', () => {
    it('puts the eyebrow in a tab at the top-left corner, as the App Store does', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

      expect(view.container.querySelector('[data-slot="feature-card-eyebrow"]')).toHaveClass(
        'absolute',
        'top-0',
        'left-0',
        'uppercase'
      )
    })

    it('paints the tab in the card’s own colour, as the App Store’s tab takes the card’s tint', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const eyebrow = view.container.querySelector('[data-slot="feature-card-eyebrow"]')

      expect(eyebrow).toHaveClass('bg-tint', 'text-tint-foreground', 'font-bold')
      expect(eyebrow).not.toHaveClass('bg-black/25', 'backdrop-blur-xl')
    })

    it('is a three-by-four card with the corner §19.3 gives it', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

      // apps.apple.com rounds a Today card at 17px; `rounded-2xl` is 18 and `rounded-3xl` was 22.
      expect(view.container.querySelector('[data-slot="feature-card-ground"]')).toHaveClass('aspect-3/4', 'rounded-2xl')
      expect(view.container.querySelector('[data-slot="feature-card"]')).toHaveClass('rounded-2xl')
    })

    it('keeps the lockup row at the App Store’s size: a 40px icon, the name small, the line smaller', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const row = view.container.querySelector('[data-slot="feature-card-row"]') as HTMLElement

      expect(row.querySelector('[data-slot="app-icon"]')).toHaveClass('size-10')
      expect(row.querySelector('[data-slot="feature-card-row-name"]')).toHaveClass('text-sm')
      expect(row.querySelector('[data-slot="feature-card-row-line"]')).toHaveClass('text-xs')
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

    it('puts the lockup on a material across the bottom, with the tile icon and a glass pill', () => {
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)
      const row = view.container.querySelector('[data-slot="feature-card-row"]')

      expect(row).toHaveClass('bg-black/15', 'backdrop-blur-xl')
      expect(row?.querySelector('[data-slot="app-icon"]')).toHaveAttribute('data-size', 'tile')
      expect(row?.querySelector('[data-slot="feature-card-action"]')).toHaveClass('rounded-full')
    })

    it('lays out as the Apps tab’s hero when asked: wide from lg, the kicker as words, the lockup at 64px', () => {
      // apps.apple.com's Apps tab leads with one 1054 × 488 card, radius 17, the eyebrow as small capitals over the
      // title rather than a tab, the title at 34px, and the app's lockup at the row's 64px icon.
      const view = render(
        <FeatureCard listing={DELTA} eyebrow='Now available' actionLabel='View' href='/apps/delta' layout='hero' />
      )
      const ground = view.container.querySelector('[data-slot="feature-card-ground"]')
      const eyebrow = view.container.querySelector('[data-slot="feature-card-eyebrow"]')

      expect(ground).toHaveClass('aspect-3/4', 'sm:aspect-4/3', 'lg:aspect-13/6', 'rounded-2xl')
      expect(eyebrow).not.toHaveClass('absolute', 'bg-tint')
      expect(eyebrow).toHaveClass('uppercase', 'text-xs')
      expect(view.container.querySelector('[data-slot="feature-card-title"]')).toHaveClass('lg:text-4xl')
      expect(view.container.querySelector('[data-slot="feature-card-row"] [data-slot="app-icon"]')).toHaveClass(
        'size-16'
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

    it('darkens the artwork on hover and shrinks under a press, as the App Store’s cards do', () => {
      // apps.apple.com changes nothing but the cursor on hover, and the iOS Today card scales down under a finger.
      const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

      expect(view.container.querySelector('[data-slot="feature-card-art"]')?.className).toMatch(
        /group-hover\/feature:brightness-95/
      )
      expect(view.container.querySelector('[data-slot="feature-card-ground"]')).not.toHaveClass(
        'group-hover/feature:shadow-md'
      )
      expect(view.container.querySelector('[data-slot="feature-card"]')).toHaveClass('active:scale-95')
      expect(view.container.querySelector('[data-slot="feature-card"]')).not.toHaveClass('active:opacity-70')
    })
  })
})
