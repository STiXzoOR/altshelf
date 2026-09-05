import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { HealthDot } from '@/components/storefront/health-dot'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** Whether a source's feed answered last time anyone asked. */

const LABELS = { healthy: 'Updating normally', degraded: 'Last update failed', unreachable: 'Feed unreachable' }

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

describe('health-dot', () => {
  it('gives a reader the words rather than the colour', () => {
    // A coloured dot alone says nothing to a screen reader and nothing to anyone who cannot tell red from green.
    const view = render(<HealthDot health='unreachable' labels={LABELS} />)

    expect(view.container.querySelector('[data-slot="health-dot-mark"]')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Feed unreachable')).toBeInTheDocument()
  })

  it('shows the same words on hover through the browser’s own tooltip, and hydrates nothing to do it', () => {
    // The preview's front carried twelve of these, each a tooltip island; the browser's title needs no script.
    const view = render(<HealthDot health='healthy' labels={LABELS} />)
    const dot = view.container.querySelector('[data-slot="health-dot"]')

    expect(dot).toHaveAttribute('title', 'Updating normally')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows the words at every size when the caller says so, as in a hero with room for them', () => {
    const view = render(<HealthDot health='healthy' labels={LABELS} labelled />)
    const label = view.container.querySelector('[data-slot="health-dot-label"]')

    expect(label).toHaveTextContent(LABELS.healthy)
    expect(label).not.toHaveClass('sr-only')
  })

  it('keeps the words for a reader alone when the caller says so, as a card with one line under the name', () => {
    const view = render(<HealthDot health='healthy' labels={LABELS} labelled={false} />)
    const label = view.container.querySelector('[data-slot="health-dot-label"]')

    expect(label).toHaveClass('sr-only')
    expect(label).not.toHaveClass('lg:not-sr-only')
    expect(screen.getByText('Updating normally')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(<HealthDot health='degraded' labels={LABELS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
