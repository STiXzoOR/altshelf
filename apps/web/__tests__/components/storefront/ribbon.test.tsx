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
    expect(screen.queryByRole('link', { name: /184.2 MB/ })).toBeNull()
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

  it('has no axe violations', async () => {
    const view = render(<Ribbon items={ITEMS} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
