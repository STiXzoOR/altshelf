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
  { label: 'Store', value: 'PAL' }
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

  it('carries no store attribute: a caller passes the items the reader’s store is true for (ADR 0043)', () => {
    const view = render(<Ribbon items={ITEMS} />)

    for (const item of view.container.querySelectorAll('[data-slot="ribbon-item"]')) {
      expect(item).not.toHaveAttribute('data-stores')
    }
  })

  it('gives a column the room its words need before it shares out the rest, so no store’s name is cut', () => {
    const view = render(<Ribbon items={ITEMS} />)

    expect(view.container.querySelector('dl')).toHaveClass(
      'tablet:auto-cols-[minmax(max-content,1fr)]',
      'desktop:auto-cols-[minmax(max-content,1fr)]'
    )
    // A source may be called anything, and gets no more than this of it.
    expect(view.container.querySelector('[data-slot="ribbon-value"]')).toHaveClass(
      'truncate',
      'max-w-44',
      'min-[1200px]:max-w-60',
      'phone:max-w-46'
    )
  })

  it('is a description list, so a reader is told which value belongs to which term', () => {
    const view = render(<Ribbon items={ITEMS} />)

    expect(view.container.querySelector('dl')).not.toBeNull()
    expect(view.container.querySelectorAll('dt')).toHaveLength(ITEMS.length)
  })

  it('runs to the screen’s edge on a phone and is one row elsewhere', () => {
    const view = render(<Ribbon items={ITEMS} label='At a glance' />)
    const strip = view.container.querySelector('[data-slot="ribbon"]')

    expect(strip).toHaveClass('bleed', 'overflow-x-auto', 'tablet:mx-0', 'desktop:mx-0')
    expect(view.container.querySelector('dl')).toHaveClass('tablet:grid-flow-col', 'desktop:grid-flow-col')
    // A strip that scrolls has to be reachable from a keyboard, and to say what it is.
    expect(screen.getByRole('group', { name: 'At a glance' })).toHaveAttribute('tabindex', '0')
  })

  it('draws a hairline between two facts and none before the first', () => {
    const view = render(<Ribbon items={ITEMS} />)

    for (const item of view.container.querySelectorAll('[data-slot="ribbon-item"]')) {
      expect(item).toHaveClass('border-s-[0.5px]', 'first:border-s-0')
    }
  })

  it('ends a long name in an ellipsis, so one source cannot push the others off the row', () => {
    const view = render(<Ribbon items={[{ label: 'Source', value: 'A source with a very long name indeed' }]} />)

    expect(view.container.querySelector('[data-slot="ribbon-value"]')).toHaveClass('truncate')
  })

  it('has no axe violations', async () => {
    const view = render(<Ribbon items={ITEMS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('ribbon roles', () => {
  it('sets the label and the line under it small and quiet, and the figure large', () => {
    const view = render(<Ribbon items={ITEMS} />)

    expect(view.container.querySelector('[data-slot="ribbon-item"]')).toHaveClass('min-w-24', 'gap-0.5')
    expect(view.container.querySelector('[data-slot="ribbon-label"]')).toHaveClass(
      'text-subhead',
      'font-semibold',
      'uppercase',
      'text-muted-foreground'
    )
    expect(view.container.querySelector('[data-slot="ribbon-value"]')).toHaveClass(
      'text-lg/6',
      'desktop:text-xl/7',
      'font-bold'
    )
    expect(view.container.querySelector('[data-slot="ribbon-sub"]')).toHaveClass('text-xs', 'text-muted-foreground')
  })
})
