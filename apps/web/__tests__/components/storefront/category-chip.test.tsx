import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CategoryChip } from '@/components/storefront/category-chip'
import { render } from '../../helpers/render'

/** A category as a glass pill that leads to its page. */
describe('category-chip', () => {
  it('renders a link-shaped chip as a badge link', () => {
    const view = render(<CategoryChip label='Games' href='/games' />)
    const chip = screen.getByRole('link', { name: 'Games' })

    expect(chip).toHaveAttribute('href', '/games')
    expect(chip).toHaveAttribute('data-variant', 'outline')
    expect(chip).not.toHaveAttribute('aria-pressed')
    expect(view.container.querySelector('button')).toBeNull()
  })

  it('is 34px tall with its word at 14 medium, a glass pill, and answers a finger over 44', () => {
    render(<CategoryChip label='Games' href='/games' />)
    const chip = screen.getByRole('link')

    expect(chip).toHaveClass('h-8.5', 'px-3.75', 'text-sm', 'font-medium', 'rounded-full', 'material-glass')
    expect(chip).toHaveClass('relative', 'after:absolute', 'after:-inset-y-1.5')
    // The badge clips what overflows it, and the target is what overflows it.
    expect(chip).not.toHaveClass('overflow-hidden')
  })

  it('has no axe violations', async () => {
    const view = render(<CategoryChip label='Games' href='/games' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
