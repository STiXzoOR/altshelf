import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CategoryChip } from '@/components/storefront/category-chip'
import { render } from '../../helpers/render'

/** A category as a glass pill: a link into its page, or a filter a reader turns on and off. */
describe('category-chip', () => {
  it('renders a link-shaped chip as a badge link', () => {
    const view = render(<CategoryChip label='Games' href='/categories/games' />)
    const chip = screen.getByRole('link', { name: 'Games' })

    expect(chip).toHaveAttribute('href', '/categories/games')
    expect(chip).toHaveAttribute('data-variant', 'outline')
    expect(chip).not.toHaveAttribute('aria-pressed')
    expect(view.container.querySelector('button')).toBeNull()
  })

  it('is a toggle with aria-pressed, a glass pill, and tinted glass when pressed', () => {
    // UI SDK writes both attributes; `aria-pressed` is what a reader hears, and `data-pressed` what the glass follows.
    const view = render(<CategoryChip label='Games' pressed={false} onPress={() => {}} />)
    const chip = screen.getByRole('button', { name: 'Games' })
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    expect(chip).not.toHaveAttribute('data-pressed')
    expect(chip).toHaveClass('not-data-pressed:material-glass', 'data-pressed:material-tinted', 'rounded-full')

    view.rerender(<CategoryChip label='Games' pressed onPress={() => {}} />)
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(chip).toHaveAttribute('data-pressed')
  })

  it('says when it is pressed, by the pointer and by the keyboard, and leaves the answer to its caller', async () => {
    const onPress = vi.fn()
    render(<CategoryChip label='Games' pressed={false} onPress={onPress} />)
    const chip = screen.getByRole('button', { name: 'Games' })

    await userEvent.click(chip)
    await userEvent.keyboard('{Enter}')

    expect(onPress).toHaveBeenCalledTimes(2)
    expect(chip).toHaveAttribute('aria-pressed', 'false')
  })

  it('is 34px tall with its word at 14 medium in either shape, and answers a finger over 44', () => {
    render(<CategoryChip label='Games' href='/categories/games' />)
    render(<CategoryChip label='Social' pressed={false} onPress={() => {}} />)

    for (const chip of [screen.getByRole('link'), screen.getByRole('button')]) {
      expect(chip).toHaveClass('h-8.5', 'px-3.75', 'text-sm', 'font-medium', 'rounded-full')
      expect(chip).toHaveClass('relative', 'after:absolute', 'after:-inset-y-1.5')
      // The badge clips what overflows it, and the target is what overflows it.
      expect(chip).not.toHaveClass('overflow-hidden')
    }
    expect(screen.getByRole('link')).toHaveClass('material-glass')
  })

  it('has no axe violations in either shape', async () => {
    for (const chip of [
      <CategoryChip key='link' label='Games' href='/categories/games' />,
      <CategoryChip key='toggle' label='Games' pressed onPress={() => {}} />
    ]) {
      const view = render(chip)
      const results = await axe(view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
      view.unmount()
    }
  })
})
