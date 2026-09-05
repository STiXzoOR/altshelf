import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BrowseSearch } from '@/modules/hub/browse-search'
import { render } from '../../helpers/render'

/**
 * The browse page's own search field is the phone's: from `sm` the sidebar carries the App Store's search field,
 * and a second one in the page title would be the same control twice on one screen.
 */
describe('browse-search', () => {
  it('sits in the title on a phone only, where there is no sidebar to search from', () => {
    render(<BrowseSearch />)

    expect(screen.getByRole('searchbox').closest('[class*="sm:hidden"]')).not.toBeNull()
  })
})
