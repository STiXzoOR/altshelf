import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { TrustBadge } from '@/components/storefront/trust-badge'
import { render } from '../../helpers/render'

/** A reviewer's judgement about who publishes a source, in a word. */

const LABELS = {
  official: 'Official',
  developer: 'Developer',
  community: 'Community',
  unverified: 'Unverified'
}

describe('trust-badge', () => {
  it('shows the label for the level it was given', () => {
    render(<TrustBadge trust='developer' labels={LABELS} />)

    expect(screen.getByText('Developer')).toBeInTheDocument()
  })

  it('renders nothing at all for a level the registry does not define', () => {
    // An empty badge is a visual claim that something was checked. Rendering nothing says what is true.
    const unknownLevel = 'sponsored' as never
    const view = render(<TrustBadge trust={unknownLevel} labels={LABELS} />)

    expect(view.container).toBeEmptyDOMElement()
  })

  it('separates the levels by more than colour', () => {
    // Colour alone fails anyone who cannot see it, so the word is the signal and the colour is the reinforcement.
    const official = render(<TrustBadge trust='official' labels={LABELS} />)
    const unverified = render(<TrustBadge trust='unverified' labels={LABELS} />)

    expect(official.container.textContent).not.toBe(unverified.container.textContent)
  })

  it('is the trust badge for a level a reviewer vouches for, and quieter for the two nobody does', () => {
    const variantOf = (trust: 'official' | 'developer' | 'community' | 'unverified') => {
      const view = render(<TrustBadge trust={trust} labels={LABELS} />)
      const variant = view.container.querySelector('[data-slot="trust-badge"]')?.getAttribute('data-variant')
      view.unmount()
      return variant
    }

    expect(variantOf('official')).toBe('trust')
    expect(variantOf('developer')).toBe('trust')
    expect(variantOf('community')).toBe('label')
    expect(variantOf('unverified')).toBe('label')
  })

  it('has no axe violations', async () => {
    const view = render(<TrustBadge trust='official' labels={LABELS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
