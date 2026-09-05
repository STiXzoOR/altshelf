import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { Ribbon } from '@/components/storefront/ribbon'
import { render } from '../../helpers/render'

/**
 * The information strip under an app's header — size, age rating, category, version. Values are digits beside each
 * other, so they are `tabular-nums`: without it a column of numbers jitters as the strip scrolls.
 */

const ITEMS = [
  { label: 'Size', value: '184.2 MB' },
  { label: 'Age', value: '4+', sub: 'Years Old' },
  { label: 'Category', value: 'Games', href: '/apps?category=games' },
  { label: 'Store', value: 'PAL', stores: ['pal'] as const }
]

describe('ribbon', () => {
  it('renders a term and its value for every item', () => {
    render(<Ribbon items={ITEMS} />)

    expect(screen.getByText('Size')).toBeInTheDocument()
    expect(screen.getByText('184.2 MB')).toBeInTheDocument()
    expect(screen.getByText('Years Old')).toBeInTheDocument()
  })

  it('renders an item with a destination as a link and one without as plain text', () => {
    render(<Ribbon items={ITEMS} />)

    expect(screen.getByRole('link', { name: /Games/ })).toHaveAttribute('href', '/apps?category=games')
    // The App Store's ribbon links — the developer, the chart's category — are set like the other figures.
    expect(screen.getByRole('link', { name: /Games/ })).not.toHaveClass('text-primary')
    expect(screen.queryByRole('link', { name: /184.2 MB/ })).toBeNull()
  })

  it("sets its figures in the App Store's ribbon grey, a step stronger than a secondary label", () => {
    const view = render(<Ribbon items={ITEMS} />)

    expect(view.container.querySelector('[data-slot="ribbon-value"]')).toHaveClass('text-ribbon-foreground')
  })

  it('holds the digits still while the strip scrolls', () => {
    const view = render(<Ribbon items={ITEMS} />)

    for (const value of view.container.querySelectorAll('[data-slot="ribbon-value"]')) {
      expect(value).toHaveClass('tabular-nums')
    }
  })

  it('carries the stores an item belongs to, so the switch can hide it', () => {
    const view = render(<Ribbon items={ITEMS} />)
    const items = [...view.container.querySelectorAll('[data-slot="ribbon-item"]')]

    expect(items.at(-1)).toHaveAttribute('data-stores', 'pal')
    expect(items[0]).not.toHaveAttribute('data-stores')
  })

  it('is a description list, so a reader is told which value belongs to which term', () => {
    const view = render(<Ribbon items={ITEMS} />)

    expect(view.container.querySelector('dl')).not.toBeNull()
    expect(view.container.querySelectorAll('dt')).toHaveLength(ITEMS.length)
  })

  it('runs under the gutter to the screen edge on a phone, and snaps back to it', () => {
    const view = render(<Ribbon items={ITEMS} />)
    const strip = view.container.querySelector('[data-slot="ribbon"]')

    expect(strip).toHaveClass(
      '-mx-4',
      'px-4',
      'scroll-px-4',
      'sm:-mx-6',
      'sm:px-6',
      'sm:scroll-px-6',
      'lg:mx-0',
      'lg:px-0'
    )
    expect(strip).not.toHaveClass('-mx-6')
  })

  it('has no axe violations', async () => {
    const view = render(<Ribbon items={ITEMS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** Milestone 4b (§19.2): the label, value and sub roles, and the on-tint variant inside a hero. */
describe('ribbon roles', () => {
  it('sets the three roles on every item, at the width §19.3 gives a phone item', () => {
    const view = render(<Ribbon items={ITEMS} />)

    // §20.9's information ribbon: the label at subhead semibold in capitals, the value at title-1 bold, the sub
    // at subhead, each 4px apart.
    expect(view.container.querySelector('[data-slot="ribbon-item"]')).toHaveClass('min-w-24', 'gap-1')
    expect(view.container.querySelector('[data-slot="ribbon-label"]')).toHaveClass(
      'text-subhead',
      'font-semibold',
      'uppercase',
      'text-muted-foreground'
    )
    expect(view.container.querySelector('[data-slot="ribbon-label"]')).not.toHaveClass('text-xs', 'tracking-wide')
    expect(view.container.querySelector('[data-slot="ribbon-value"]')).toHaveClass('text-title-1', 'font-bold')
    expect(view.container.querySelector('[data-slot="ribbon-value"]')).not.toHaveClass('text-xl')
    expect(view.container.querySelector('[data-slot="ribbon-sub"]')).toHaveClass(
      'text-subhead',
      'text-muted-foreground'
    )
  })

  it('reads on a tinted ground when it sits inside a hero', () => {
    const view = render(<Ribbon items={ITEMS} onTint />)
    const label = view.container.querySelector('[data-slot="ribbon-label"]')

    // Solid, never dimmed: the tint pair guarantees AA for solid white only.
    expect(label).toHaveClass('text-tint-foreground')
    expect(label).not.toHaveClass('text-muted-foreground')
    expect(label?.className ?? '').not.toMatch(/opacity|foreground\//)
    expect(view.container.querySelector('[data-slot="ribbon-sub"]')).toHaveClass('text-tint-foreground')
  })
})
