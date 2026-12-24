import { GameController01Icon } from '@hugeicons/core-free-icons'
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import type { AppView } from '@altshelf/constants/catalog'
import { DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { contrast } from '@altshelf/core/colors'
import { CategoryTile } from '@/components/storefront/category-tile'
import { render } from '../../helpers/render'

/** A category as one coloured link, painted from the apps in it. */
const TINTED: readonly AppView[] = [
  { ...DELTA.app, tint: 'oklch(0.4 0.15 260)' },
  { ...DOLPHIN.app, tint: 'oklch(0.9 0.17 95)' }
]

function renderTile(apps: readonly AppView[] = [], tint?: string) {
  const view = render(<CategoryTile label='Games' href='/games' icon={GameController01Icon} apps={apps} tint={tint} />)
  return { view, tile: screen.getByRole('link', { name: 'Games' }) }
}

const coloursOf = (style: string | null): string[] => (style ?? '').match(/oklch\([^)]*\)/g) ?? []

describe('category-tile', () => {
  it('is one link into the category, named for the category alone', () => {
    const shown = renderTile(TINTED)

    expect(shown.tile).toHaveAttribute('href', '/games')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it("paints recipe D from its apps' colours", () => {
    const shown = renderTile(TINTED)
    const ground = shown.view.container.querySelector<HTMLElement>('[data-slot="category-tile-ground"]')

    expect(ground?.getAttribute('style')).toContain('radial-gradient(circle at 3% -50%')
    expect(ground?.getAttribute('style')).toContain('oklch(0.4 0.15 260)')
  })

  it('darkens every colour until its white name reads on it', () => {
    const shown = renderTile(TINTED)
    const ground = shown.view.container.querySelector<HTMLElement>('[data-slot="category-tile-ground"]')
    const colours = coloursOf(ground?.getAttribute('style') ?? null)

    expect(colours.length).toBeGreaterThanOrEqual(4)
    for (const colour of colours) {
      expect(contrast('oklch(1 0 0)', colour), colour).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("falls back to the category's own colour when its apps published none", () => {
    const shown = renderTile([], 'oklch(0.62 0.17 255)')

    expect(shown.view.container.querySelector('[data-slot="category-tile-ground"]')).toBeNull()
    expect(shown.tile).toHaveClass('bg-tint')
    expect(shown.tile.style.getPropertyValue('--tint')).toBe('oklch(0.4216 0.1388 255)')
  })

  it('shows two of its apps in the corner, and its glyph when it has none to show', () => {
    const shown = renderTile([...TINTED, DELTA.app])
    expect(shown.view.container.querySelectorAll('[data-slot="app-icon"]')).toHaveLength(2)
    expect(shown.view.container.querySelector('[data-slot="category-tile-corner"]')).toHaveAttribute(
      'aria-hidden',
      'true'
    )
    shown.view.unmount()

    const bare = renderTile([])
    expect(bare.view.container.querySelector('[data-slot="category-tile-corner"] svg')).not.toBeNull()
  })

  it('never shows a mature app’s icon, whose blur a reader could not lift inside a link', () => {
    const shown = renderTile([{ ...DELTA.app, sensitive: true }])

    expect(shown.view.container.querySelector('[data-slot="app-icon"]')).toBeNull()
    expect(shown.view.container.querySelector('[data-slot="sensitive"]')).toBeNull()
  })

  it('is 104px tall and rounded at 24, with its name at the foot, and gives under a press', () => {
    const shown = renderTile(TINTED)

    expect(shown.tile).toHaveClass(
      'h-26',
      'items-end',
      'rounded-2xl',
      'p-3.5',
      'text-title-3',
      'font-bold',
      'text-white'
    )
    expect(shown.tile).toHaveClass(
      'active:scale-97',
      'motion-reduce:transition-none',
      'focus-visible:ring-2',
      'focus-visible:ring-ring'
    )
    expect(shown.tile).not.toHaveClass('aspect-video')
  })

  it('has no axe violations', async () => {
    const shown = renderTile(TINTED)
    const results = await axe(shown.view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
