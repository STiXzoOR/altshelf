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

  it('carries no store attribute, because the store is applied by the server (ADR 0043)', () => {
    const view = render(<FeatureCard listing={DELTA} eyebrow='Games' actionLabel='View' href='/apps/delta' />)

    expect(view.container.querySelector('[data-slot="feature-card"]')).not.toHaveAttribute('data-stores')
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

      // A fifth of black let white on the View pill score 2.0 on yellow art (2026-09-07); half holds AA on white art
      // under the black-quarter pill.
      expect(row).toHaveClass('h-20', 'bg-black/50', 'px-4', 'gap-4')
      expect(row).not.toHaveClass('backdrop-blur-xl', 'bg-black/15', 'bg-black/20', 'bg-black/35')
      expect(row.querySelector('[data-slot="app-icon"]')).toHaveClass('size-12')
      expect(row.querySelector('[data-slot="feature-card-row-name"]')).toHaveClass('text-title-3', 'font-semibold')
      expect(row.querySelector('[data-slot="feature-card-row-line"]')).toHaveClass('text-callout', 'text-white/56')
      expect(row.querySelector('[data-slot="feature-card-action"]')).toHaveClass('rounded-full', 'bg-black/25', 'h-8')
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

      expect(row).toHaveClass('bg-black/50')
      expect(row?.querySelector('[data-slot="app-icon"]')).toHaveAttribute('data-size', 'tile')
      expect(row?.querySelector('[data-slot="feature-card-action"]')).toHaveClass('rounded-full')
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
