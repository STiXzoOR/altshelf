import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { ChartCard } from '@/components/storefront/chart-card'
import { render } from '../../helpers/render'

/**
 * The Top Charts card (§19.6): a rank in the corner, a centred icon, the name, a line under it and a View pill that
 * is a `span`, because the card is the link and a control inside a link is two things to press.
 */
function cardIn(container: HTMLElement): HTMLElement {
  const card = container.querySelector('[data-slot="chart-card"]')
  if (card === null) {
    throw new Error('no chart card rendered')
  }
  return card as HTMLElement
}

const icon = <AppIcon app={DELTA.app} size='tile' />

describe('chart-card', () => {
  it('is the link itself, with the View label as its own words', () => {
    const view = render(<ChartCard href='/apps/delta' icon={icon} name='Delta' actionLabel='View' />)

    expect(screen.getByRole('link')).toBe(cardIn(view.container))
    expect(view.container.querySelector('button')).toBeNull()
    expect(view.container.querySelector('[data-slot="chart-card-action"]')?.tagName).toBe('SPAN')
    expect(view.container.querySelector('[data-slot="chart-card-action"]')).toHaveTextContent('View')
  })

  it('shows the rank in the corner when the chart is ranked, and no slot when it is not', () => {
    const ranked = render(<ChartCard href='/apps/delta' icon={icon} name='Delta' actionLabel='View' rank={7} />)
    expect(ranked.container.querySelector('[data-slot="chart-card-rank"]')).toHaveTextContent('7')
    expect(ranked.container.querySelector('[data-slot="chart-card-rank"]')).toHaveClass('tabular-nums')
    ranked.unmount()

    const plain = render(<ChartCard href='/apps/delta' icon={icon} name='Delta' actionLabel='View' />)
    expect(plain.container.querySelector('[data-slot="chart-card-rank"]')).toBeNull()
  })

  it('centres the icon and clamps the name to two lines, at the chart card role', () => {
    const view = render(<ChartCard href='/apps/delta' icon={icon} name='Delta' actionLabel='View' />)
    const name = view.container.querySelector('[data-slot="chart-card-name"]')

    expect(name).toHaveClass('line-clamp-2', 'text-headline', 'font-semibold', 'text-center')
    expect(name).not.toHaveClass('text-sm')
    expect(view.container.querySelector('[data-slot="chart-card-icon"] [data-slot="app-icon"]')).not.toBeNull()
  })

  it('renders the line and the meta under the name when given', () => {
    render(
      <ChartCard
        href='/apps/delta'
        icon={icon}
        name='Delta'
        line='Classic games, one app'
        meta={<span>Official</span>}
        actionLabel='View'
      />
    )

    expect(screen.getByText('Classic games, one app')).toBeInTheDocument()
    expect(screen.getByText('Official')).toBeInTheDocument()
  })

  it('carries the data attributes a caller wants on the link, so a filter can read them', () => {
    const view = render(
      <ChartCard
        href='/sources/stix'
        icon={icon}
        name='STiX'
        actionLabel='View'
        slot='source-card'
        dataset={{ trust: 'developer', health: 'healthy' }}
      />
    )
    const card = view.container.querySelector('[data-slot="source-card"]') as HTMLElement

    expect(screen.getByRole('link')).toBe(card)
    expect(card.dataset['trust']).toBe('developer')
    expect(card.dataset['health']).toBe('healthy')
  })

  it("keeps the App Store's card anatomy: 24px of padding, the rank at title-1 in the corner, the small pill", () => {
    // apps.apple.com's Top Charts card at 1440: 200px square, radius 24, padding 24, the rank 22px semibold in the
    // secondary label at the corner, the name at 13px semibold, the line at 12, a small pill at the foot.
    const view = render(<ChartCard href='/apps/delta' icon={<span />} name='Delta' rank={1} actionLabel='View' />)

    expect(view.container.querySelector('[data-slot="chart-card-rank"]')).toHaveClass(
      'text-title-1',
      'font-semibold',
      'text-muted-foreground',
      'top-4',
      'left-4'
    )
    expect(view.container.querySelector('[data-slot="chart-card-body"]')).toHaveClass('p-6', 'gap-2')
    expect(view.container.querySelector('[data-slot="chart-card-line"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="chart-card-action"]')).toHaveClass('h-6', 'text-subhead')
  })

  it("is white on the App Store's small shadow, rounded at 24, in both schemes, and nothing moves under a press", () => {
    const view = render(<ChartCard href='/apps/delta' icon={<span />} name='Delta' actionLabel='View' />)
    const body = view.container.querySelector('[data-slot="chart-card-body"]')

    expect(body).toHaveClass('rounded-2xl', 'bg-card', 'shadow-sm')
    expect(body).not.toHaveClass('bg-background', 'shadow-md', 'dark:shadow-none', 'rounded-3xl')
    expect(view.container.querySelector('[data-slot="chart-card"]')).toHaveClass('rounded-2xl')
    expect(view.container.querySelector('[data-slot="chart-card"]')).not.toHaveClass('active:scale-95', 'rounded-3xl')
  })

  it('has no axe violations', async () => {
    const view = render(
      <ChartCard href='/apps/delta' icon={icon} name='Delta' line='Games' actionLabel='View' rank={1} />
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
