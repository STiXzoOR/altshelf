import { GameController01Icon } from '@hugeicons/core-free-icons'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CategoryChip } from '@/components/storefront/category-chip'
import { render } from '../../helpers/render'

/**
 * The category pill across the top of the Apps page (§19.6). apps.apple.com draws it as a white pill lifted by a
 * shadow on the page ground, with a glyph before the word, and on the secondary fill in dark — never with a border.
 */
describe('category-chip', () => {
  it("is a link into the category's page, as the App Store's chips are, and never a button", () => {
    const view = render(<CategoryChip label='Games' href='/categories/games' icon={GameController01Icon} />)

    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/categories/games')
    expect(view.container.querySelector('button')).toBeNull()
    expect(screen.getByRole('link', { name: 'Games' })).not.toHaveAttribute('aria-pressed')
  })

  it('lifts off the page with a shadow rather than a border, as apps.apple.com’s chips do', () => {
    render(<CategoryChip label='Games' href='/apps?category=games' icon={GameController01Icon} />)
    const chip = screen.getByRole('link', { name: 'Games' })

    // `--chip`: white, and the App Store's #363638 dark — opaque, so the chip reads over the ambient wash (2026-09-07).
    expect(chip).toHaveClass('shadow-sm', 'border-transparent', 'bg-chip')
    expect(chip).not.toHaveClass('bg-card')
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

  it('has no axe violations', async () => {
    const view = render(<CategoryChip label='Games' href='/apps?category=games' icon={GameController01Icon} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
