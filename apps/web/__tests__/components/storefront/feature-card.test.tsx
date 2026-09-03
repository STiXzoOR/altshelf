import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA } from '@altshelf/constants/test-support/catalog'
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
})
