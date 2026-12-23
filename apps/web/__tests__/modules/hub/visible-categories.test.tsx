import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CATEGORY_MINIMUM_APPS } from '@/modules/hub/categories'
import { useVisibleCategories, VisibleCategoriesProvider } from '@/modules/hub/visible-categories'
import { render } from '../../helpers/render'

function Listed() {
  return <output>{useVisibleCategories().join(' ')}</output>
}

const COUNTS = {
  other: 3515,
  utilities: 252,
  games: 137,
  entertainment: 48,
  social: 39,
  'photo-video': 18,
  lifestyle: 5,
  developer: 2
}

const counted = (counts: Record<string, number>) => Object.entries(counts).map(([id, count]) => ({ id, count }))

/** Which categories the sidebar lists: the ones worth a shelf, and not Games, which has a tab; Other comes last. */
describe('the visible categories', () => {
  it('keeps the categories with at least CATEGORY_MINIMUM_APPS apps, leaving out games, and other last whatever it holds', () => {
    render(
      <VisibleCategoriesProvider categories={counted(COUNTS)}>
        <Listed />
      </VisibleCategoriesProvider>
    )

    expect(CATEGORY_MINIMUM_APPS).toBe(6)
    expect(screen.getByRole('status')).toHaveTextContent('utilities entertainment social photo-video other')
  })

  it('counts six as enough and five as too few, and drops a word that is no category', () => {
    render(
      <VisibleCategoriesProvider categories={counted({ developer: 6, lifestyle: 5, widgets: 400 })}>
        <Listed />
      </VisibleCategoriesProvider>
    )

    expect(screen.getByRole('status').textContent).toBe('developer')
  })

  it('is none outside the provider', () => {
    render(<Listed />)

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
