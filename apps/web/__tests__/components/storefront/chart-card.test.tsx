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

const icon = <AppIcon app={DELTA.app} size='chart' />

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

  it('breaks a name that is one long word across its two lines rather than cutting it at the column (2026-09-07)', () => {
    const view = render(<ChartCard href='/sources/x' icon={icon} name='swaggyP36000IPALibrary' actionLabel='View' />)

    expect(view.container.querySelector('[data-slot="chart-card-name"]')).toHaveClass('break-words', 'line-clamp-2')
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

  it("keeps the App Store's card anatomy, read from the charts dump on 2026-09-06 at three widths", () => {
    // `.container`: a flex column centred in 24px of padding with 10 between its parts, square from lg and 9:10
    // below (201 × 201 at 1440, 252 × 280 on the tablet, 160 × 178 on the phone); `.ordinal` absolute at 12 / 12, 22 /
    // 26 semibold in the secondary label (15 / 20 on the phone); the icon two fifths of the content's width with 4
    // above (61 at 1440, 82 on the tablet, 45 on the phone); the name 13px semibold at a 1.1 line height clamped at
    // two (15 / 20 on the tablet); the line 11 / 14 secondary; the pill the one every row has.
    const view = render(<ChartCard href='/apps/delta' icon={<span />} name='Delta' rank={1} actionLabel='View' />)
    const body = view.container.querySelector('[data-slot="chart-card-body"]')

    expect(body).toHaveClass('flex', 'flex-col', 'items-center', 'justify-center', 'gap-2.5', 'p-6', 'text-center')
    expect(body).toHaveClass('aspect-[9/10]', 'lg:aspect-square')
    expect(view.container.querySelector('[data-slot="chart-card-rank"]')).toHaveClass(
      'text-title-3',
      'sm:text-title-1',
      'font-semibold',
      'text-muted-foreground',
      'top-3',
      'left-3'
    )
    expect(view.container.querySelector('[data-slot="chart-card-icon"]')).toHaveClass('mt-1', 'aspect-square', 'w-2/5')
    expect(view.container.querySelector('[data-slot="chart-card-name"]')).toHaveClass(
      'leading-[1.1]',
      'sm:text-title-3',
      'sm:leading-5',
      'lg:text-headline',
      'lg:leading-[1.1]'
    )
    expect(view.container.querySelector('[data-slot="chart-card-line"]')).toBeNull()
    const action = view.container.querySelector('[data-slot="chart-card-action"]')
    expect(action).toHaveClass('h-7.5', 'desktop:h-7', 'px-4', 'text-body', 'font-bold')
    // `margin-top: auto`: at the foot when the card has room to spare (the tablet), packed with the rest when not.
    expect(action).toHaveClass('mt-auto')
    // One pill wherever Get appears: nothing here resizes its word or its height.
    expect(action?.className).not.toMatch(/(sm|lg):(h|text)-/)
  })

  it('sets the line at the subhead in the secondary label, 4 under the name', () => {
    const view = render(<ChartCard href='/apps/delta' icon={<span />} name='Delta' line='Games' actionLabel='View' />)

    expect(view.container.querySelector('[data-slot="chart-card-words"]')).toHaveClass('flex', 'flex-col', 'gap-1')
    expect(view.container.querySelector('[data-slot="chart-card-line"]')).toHaveClass(
      'line-clamp-1',
      'text-subhead',
      'text-muted-foreground'
    )
  })

  it("is white on the App Store's small shadow, rounded at 24, in both schemes, and nothing moves under a press", () => {
    const view = render(<ChartCard href='/apps/delta' icon={<span />} name='Delta' actionLabel='View' />)
    const body = view.container.querySelector('[data-slot="chart-card-body"]')

    expect(body).toHaveClass('rounded-2xl', 'bg-card', 'shadow-sm', 'ring-0')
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
