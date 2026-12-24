import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { InfoGrid } from '@/components/storefront/info-grid'
import { render } from '../../helpers/render'

/** The Information section: a `dl` that is a grouped card, and columns on a desktop. */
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

  it('is one card of rows on a phone and an iPad, and three columns on the page’s ground on a desktop', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)

    expect(view.container.querySelector('[data-slot="info-grid"]')).toHaveClass(
      'bg-card',
      'rounded-3xl',
      'desktop:grid',
      'desktop:grid-cols-3',
      'desktop:bg-transparent'
    )
  })

  it('separates the rows with a hairline, which every row of a desktop’s has', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)

    for (const row of view.container.querySelectorAll('[data-slot="info-grid-row"]')) {
      expect(row).toHaveClass('border-b-[0.5px]', 'last:border-b-0', 'desktop:last:border-b-[0.5px]')
    }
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

  it('says the term quietly, and smaller where it stands over its value', () => {
    const view = render(<InfoGrid entries={ENTRIES} />)

    expect(view.container.querySelector('dt')).toHaveClass('text-body', 'text-muted-foreground', 'desktop:text-callout')
    expect(view.container.querySelector('dd')).toHaveClass('text-body')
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
