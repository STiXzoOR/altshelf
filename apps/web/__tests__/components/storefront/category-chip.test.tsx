import { GameController01Icon } from '@hugeicons/core-free-icons'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CategoryChip } from '@/components/storefront/category-chip'
import { render } from '../../helpers/render'

/**
 * The category pill across the top of the Apps page (§19.6). apps.apple.com draws it as a white pill lifted by a
 * shadow on the page ground, with a glyph before the word, and on the secondary fill in dark — never with a border.
 */
describe('category-chip', () => {
  it('is a link when given somewhere to go, and a pressable button when it filters', async () => {
    const onPress = vi.fn()
    render(
      <>
        <CategoryChip label='Games' href='/apps?category=games' icon={GameController01Icon} />
        <CategoryChip label='Utilities' pressed={false} onPress={onPress} />
      </>
    )

    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/apps?category=games')
    await userEvent.click(screen.getByRole('button', { name: 'Utilities' }))
    expect(onPress).toHaveBeenCalledOnce()
  })

  it('lifts off the page with a shadow rather than a border, as apps.apple.com’s chips do', () => {
    render(<CategoryChip label='Games' href='/apps?category=games' icon={GameController01Icon} />)
    const chip = screen.getByRole('link', { name: 'Games' })

    expect(chip).toHaveClass('shadow-sm', 'border-transparent', 'bg-card')
    expect(chip).not.toHaveClass('bg-background', 'dark:bg-muted')
    expect(chip.querySelector('svg')).not.toBeNull()
  })

  it("is the App Store's chip: 29px, rounded at 9, 10px of padding, the word at headline semibold, a 16px glyph", () => {
    render(<CategoryChip label='Games' href='/apps?category=games' icon={GameController01Icon} />)
    const chip = screen.getByRole('link', { name: 'Games' })

    expect(chip).toHaveClass('h-7.25', 'rounded-md', 'px-2.5', 'text-headline', 'font-semibold')
    expect(chip).not.toHaveClass('h-8', 'rounded-full', 'text-sm')
    expect(chip.querySelector('svg')).toHaveAttribute('width', '16')
  })

  it('keeps the pressed chip on the key colour, so the chosen filter is the one thing coloured in the row', () => {
    render(<CategoryChip label='Games' pressed onPress={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Games' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Games' })).toHaveClass('bg-primary')
  })

  it('has no axe violations', async () => {
    const view = render(<CategoryChip label='Games' href='/apps?category=games' icon={GameController01Icon} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
