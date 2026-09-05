import { GameController01Icon } from '@hugeicons/core-free-icons'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { CategoryTile } from '@/components/storefront/category-tile'
import { render } from '../../helpers/render'

/**
 * The App Store's category tile: a coloured card with the category's glyph in its corner and its name at the foot,
 * laid out five across on a desktop. One link, in the category's own colour through the tint pair.
 */
function renderTile(tint?: string) {
  return render(
    <CategoryTile
      label='Games'
      href='/apps?category=games'
      icon={GameController01Icon}
      {...(tint === undefined ? {} : { tint })}
    />
  )
}

describe('category-tile', () => {
  it('is one link into browse, named for the category', () => {
    renderTile()

    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/apps?category=games')
  })

  it('paints the category’s colour as the ground through the tint pair', () => {
    const view = renderTile('oklch(0.62 0.17 255)')
    const tile = view.container.querySelector('[data-slot="category-tile"]') as HTMLElement

    expect(tile).toHaveClass('bg-tint', 'text-tint-foreground')
    // `tintPair` keeps the hue and chroma and moves L only, until white reads on it.
    expect(tile.style.getPropertyValue('--tint')).toMatch(/^oklch\([\d.]+ 0\.17 255\)$/)
    expect(tile.style.getPropertyValue('--tint-foreground')).toBe('oklch(1 0 0)')
  })

  it('carries the glyph, hidden from a reader who already has the name', () => {
    const view = renderTile()
    const glyph = view.container.querySelector('[data-slot="category-tile-icon"]') as HTMLElement

    expect(glyph).toHaveAttribute('aria-hidden', 'true')
    expect(glyph.querySelector('svg')).not.toBeNull()
  })

  it('has no axe violations', async () => {
    const view = renderTile('oklch(0.62 0.17 255)')
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
