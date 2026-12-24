import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { SearchField } from '@/components/storefront/search-field'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** When the suggestions are fetched. What they do in the field's place is `search-suggestions.test.tsx`. */
const fetched = vi.hoisted(() => vi.fn())

vi.mock('@/components/storefront/search-suggestions', async (importOriginal) => {
  fetched()
  return importOriginal()
})

const words = {
  label: 'Suggestions',
  recent: 'Recent',
  category: 'Categories',
  topHits: 'Top hits',
  sources: 'Sources',
  closest: 'Closest matches',
  nothing: () => 'Nothing',
  unreachable: 'Unreachable',
  offline: 'Offline',
  retry: 'Try again',
  labels: LABEL_WORDS,
  count: String
}

beforeEach(() => {
  stubMatchMediaAtWidth(390)
})

it('fetches the suggestions as a finger comes down, and leaves the field under it until it has the focus', async () => {
  render(
    <SearchField
      label='Search'
      placeholder='Search'
      action='/apps'
      surface='glass'
      suggestions={{ words, categories: [] }}
    />
  )
  const field = screen.getByRole('searchbox')
  expect(fetched).not.toHaveBeenCalled()

  fireEvent.pointerDown(field)
  await waitFor(() => expect(fetched).toHaveBeenCalledOnce())
  await vi.dynamicImportSettled()
  // A tap that lost its field between the finger and the click would focus nothing.
  expect(screen.getByRole('searchbox')).toBe(field)

  fireEvent.focus(field)
  expect(await screen.findByRole('combobox')).toBeInTheDocument()
})
