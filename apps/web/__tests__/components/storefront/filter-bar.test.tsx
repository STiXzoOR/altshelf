import { GameController01Icon } from '@hugeicons/core-free-icons'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { FilterBar } from '@/components/storefront/filter-bar'
import { render } from '../../helpers/render'

/** The category chips, and the count that tells a reader what pressing one did. */

const CHIPS = [
  { value: 'all', label: 'All' },
  { value: 'games', label: 'Games' },
  { value: 'utilities', label: 'Utilities' }
]

describe('filter-bar', () => {
  it('is a named group of chips', () => {
    render(<FilterBar label='Category' options={CHIPS} value='all' onValueChange={vi.fn()} resultLabel='42 apps' />)

    expect(screen.getByRole('group', { name: 'Category' })).toBeInTheDocument()
  })

  it('marks the chosen chip as pressed rather than only colouring it', () => {
    render(<FilterBar label='Category' options={CHIPS} value='games' onValueChange={vi.fn()} resultLabel='7 apps' />)

    expect(screen.getByRole('button', { name: 'Games' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('reports the chip a reader chose', async () => {
    const onValueChange = vi.fn()

    render(
      <FilterBar label='Category' options={CHIPS} value='all' onValueChange={onValueChange} resultLabel='42 apps' />
    )
    await userEvent.click(screen.getByRole('button', { name: 'Utilities' }))

    expect(onValueChange).toHaveBeenCalledWith('utilities')
  })

  it('announces how many rows survived the filter', () => {
    // §7.11. Filtering a list without saying so leaves a screen-reader user pressing a control that appears to do
    // nothing at all.
    const view = render(
      <FilterBar label='Category' options={CHIPS} value='games' onValueChange={vi.fn()} resultLabel='7 apps' />
    )
    const status = view.container.querySelector('[data-slot="filter-bar-count"]')

    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toHaveTextContent('7 apps')
  })

  it('lays the chips out as separate pills in a scrolling row, as the App Store’s category row is, not a joined bar', () => {
    const view = render(<FilterBar label='Category' options={CHIPS} value='all' onValueChange={vi.fn()} />)
    const group = screen.getByRole('group', { name: 'Category' })

    expect(group).toHaveClass('gap-2', 'overflow-x-auto', 'no-scrollbar')
    expect(group).not.toHaveAttribute('data-slot', 'button-group')
    expect(view.container.querySelector('[data-slot="category-chip"]')).toHaveClass('rounded-full')
  })

  it('shows a glyph on a chip that has one', () => {
    render(
      <FilterBar
        label='Category'
        options={[
          { value: 'all', label: 'All' },
          { value: 'games', label: 'Games', icon: GameController01Icon }
        ]}
        value='all'
        onValueChange={vi.fn()}
      />
    )

    expect(screen.getByRole('button', { name: 'Games' }).querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'All' }).querySelector('svg')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(
      <FilterBar label='Category' options={CHIPS} value='all' onValueChange={vi.fn()} resultLabel='42 apps' />
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
