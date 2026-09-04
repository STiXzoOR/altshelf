import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { PageTitle } from '@/components/storefront/page-title'
import { render } from '../../helpers/render'

/**
 * Every hub page's large title (§19.6): the `h1`, an optional lede, an optional trailing control. On a phone it is
 * iOS's large title and the nav bar takes it over as it scrolls; from `lg` it is `apps.apple.com`'s page title.
 */

describe('page-title', () => {
  it('is the page heading, at the large-title role', () => {
    render(<PageTitle title='Apps' />)
    const heading = screen.getByRole('heading', { level: 1, name: 'Apps' })

    // §19.2: `text-4xl` on a phone, `text-2xl` from `lg`. The classes are the contract, since no test can measure.
    expect(heading).toHaveClass('text-4xl', 'lg:text-2xl', 'font-bold', 'tracking-tight')
  })

  it('renders the lede under the title when there is one, and nothing when there is not', () => {
    const withLede = render(<PageTitle title='Sources' lede='Every source AltShelf indexes.' />)
    expect(screen.getByText('Every source AltShelf indexes.')).toBeInTheDocument()
    withLede.unmount()

    const without = render(<PageTitle title='Sources' />)
    expect(without.container.querySelector('[data-slot="page-title-lede"]')).toBeNull()
  })

  it('puts the trailing control in its own slot, so the search field can sit beside the title from lg', () => {
    const view = render(<PageTitle title='Apps' trailing={<input aria-label='Search apps' />} />)

    expect(
      view.container.querySelector('[data-slot="page-title-trailing"]')?.querySelector('input')
    ).toBeInTheDocument()
  })

  it('renders no trailing slot when there is no control, so nothing reserves the space', () => {
    const view = render(<PageTitle title='Apps' />)

    expect(view.container.querySelector('[data-slot="page-title-trailing"]')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<PageTitle title='Apps' lede='Every app.' trailing={<input aria-label='Search apps' />} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
