import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { Pagination } from '@/components/storefront/pagination'
import { render } from '../../helpers/render'

/**
 * Previous, next and the count for the directory (§19.6), as links so a crawler follows them and a reader can open
 * a page in a new tab.
 */
const props = {
  label: 'Pages',
  page: 2,
  total: 12,
  hrefFor: (page: number) => `/sources?page=${page}`,
  previousLabel: 'Previous',
  nextLabel: 'Next',
  countLabel: 'Page 2 of 12'
}

describe('pagination', () => {
  it('links to the previous and the next page', () => {
    render(<Pagination {...props} />)

    expect(screen.getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/sources?page=1')
    expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/sources?page=3')
  })

  it('reads the count in the caller’s words, as a navigation landmark named by them', () => {
    render(<Pagination {...props} />)

    expect(screen.getByRole('navigation', { name: 'Pages' })).toHaveTextContent('Page 2 of 12')
  })

  it('disables previous on the first page and next on the last, without a destination', () => {
    const first = render(<Pagination {...props} page={1} countLabel='Page 1 of 12' />)
    expect(screen.queryByRole('link', { name: 'Previous' })).toBeNull()
    expect(screen.getByText('Previous').closest('[data-slot="pagination-step"]')).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/sources?page=2')
    first.unmount()

    render(<Pagination {...props} page={12} countLabel='Page 12 of 12' />)
    expect(screen.queryByRole('link', { name: 'Next' })).toBeNull()
    expect(screen.getByText('Next').closest('[data-slot="pagination-step"]')).toHaveAttribute('aria-disabled', 'true')
  })

  it('renders nothing at all for a single page', () => {
    const view = render(<Pagination {...props} page={1} total={1} countLabel='Page 1 of 1' />)

    expect(view.container).toBeEmptyDOMElement()
  })

  it('answers a finger 44px high, though it is drawn at 32', () => {
    render(<Pagination {...props} />)

    for (const name of ['Previous', 'Next']) {
      expect(screen.getByRole('link', { name })).toHaveClass('h-8', 'relative', 'after:absolute', 'after:-inset-y-1.5')
    }
  })

  it('has no axe violations', async () => {
    const view = render(<Pagination {...props} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
