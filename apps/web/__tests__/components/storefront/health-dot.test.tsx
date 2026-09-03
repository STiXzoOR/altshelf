import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

  it('shows the same words on hover, for a reader who is only looking', async () => {
    render(<HealthDot health='healthy' labels={LABELS} />)
    await userEvent.hover(screen.getByRole('button'))

    expect(await screen.findAllByText('Updating normally')).not.toHaveLength(0)
  })

  it('has no axe violations', async () => {
    const view = render(<HealthDot health='degraded' labels={LABELS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
