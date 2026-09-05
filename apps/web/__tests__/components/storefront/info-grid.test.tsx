import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { InfoGrid } from '@/components/storefront/info-grid'
import { render } from '../../helpers/render'

/**
 * The Information section (§19.6): a `dl` that is an inset grouped list on a phone — iOS's own shape — and
 * `apps.apple.com`'s two- and three-column grid from `lg`.
 */
const ENTRIES = [
  { term: 'Developer', value: 'Riley Testut' },
  { term: 'Size', value: '196 MB', numeric: true },
  { term: 'Category', value: 'Games', href: '/apps?category=games' },
  { term: 'Compatibility', value: 'Requires iOS 14.0 or later.' }
]

describe('info-grid', () => {
  it('is a description list with a term for every entry', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)

    expect(view.container.querySelector('dl')).toHaveAttribute('data-slot', 'info-grid')
    expect(view.container.querySelectorAll('dt')).toHaveLength(ENTRIES.length)
    expect(screen.getByText('Requires iOS 14.0 or later.')).toBeInTheDocument()
  })

  it('is a flat list with hairlines on a phone, as the App Store’s Information is, and a grid from lg', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)
    const list = view.container.querySelector('[data-slot="info-grid"]')

    expect(list).toHaveClass('lg:grid', 'lg:grid-cols-2', 'xl:grid-cols-3', 'lg:gap-x-5', 'lg:gap-y-6')
    expect(list).not.toHaveClass('bg-card', 'rounded-2xl', 'px-4')
  })

  it('separates the rows with hairlines on a phone and with space from lg', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)
    const rows = view.container.querySelectorAll('[data-slot="info-grid-row"]')

    expect(rows).toHaveLength(ENTRIES.length)
    expect(rows[1]).toHaveClass('border-t', 'lg:border-t-0')
  })

  it('renders a value with a destination as a link', () => {
    render(<InfoGrid entries={ENTRIES} />)

    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/apps?category=games')
  })

  it('holds a numeric value’s digits still', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)
    const values = [...view.container.querySelectorAll('dd')]

    expect(values[1]).toHaveClass('tabular-nums')
    expect(values[0]).not.toHaveClass('tabular-nums')
  })

  it('sets the label and value roles §20.9 gives the section', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)

    // §20.9: both at body — 13 on 16 from `sm`, iOS's 17 below — the term in the secondary label 4px above.
    expect(view.container.querySelector('dt')).toHaveClass('text-body', 'text-muted-foreground', 'lg:mb-1')
    expect(view.container.querySelector('dd')).toHaveClass('text-body')
    expect(view.container.querySelector('dt')).not.toHaveClass('text-sm')
  })

  it('has no axe violations', async () => {
    const view = render(<InfoGrid entries={ENTRIES} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('a link in the grid', () => {
  it('reads on the card ground, in the foreground colour with a chevron rather than the key colour', () => {
    // Review against the preview, 2026-09-04: the key colour on the inset list’s ground measured 4.33:1.
    render(<InfoGrid entries={[{ term: 'Category', value: 'Games', href: '/apps?category=games' }]} />)
    const link = screen.getByRole('link', { name: 'Games' })

    expect(link.className).not.toMatch(/text-primary/)
    expect(link.querySelector('[data-slot="info-grid-chevron"]')).not.toBeNull()
  })
})
