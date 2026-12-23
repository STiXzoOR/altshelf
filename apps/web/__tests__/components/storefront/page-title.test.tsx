import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { render } from '../../helpers/render'

/**
 * Every hub page's large title (§19.6): the `h1`, an optional lede, an optional trailing control. On a phone it is
 * iOS's large title and the nav bar takes it over as it scrolls; from `sm` it is `apps.apple.com`'s page title.
 */

describe('page-title', () => {
  it("names the page's inset: the gutter, which clears a notch, and nothing above the title, whose own 11px is the whole offset", () => {
    expect(PAGE_TITLE_INSET).toBe('px-(--gutter)')
  })

  it('is the page heading, at the large-title role', () => {
    render(<PageTitle title='Apps' />)
    const heading = screen.getByRole('heading', { level: 1, name: 'Apps' })

    // §20.6: the large-title role — iOS's 34 on a phone, apps.apple.com's 26 from `sm` — at 700. The classes
    // are the contract, since no test can measure.
    expect(heading).toHaveClass('text-large-title', 'font-bold')
    expect(heading).not.toHaveClass('text-4xl', 'lg:text-2xl')
  })

  it("sits in the App Store's header: 11px above and below the title, the lede at body size beneath", () => {
    const view = render(<PageTitle title='Apps' lede='Every app.' />)

    expect(view.container.querySelector('[data-slot="page-title"]')).toHaveClass('py-2.75')
    expect(view.container.querySelector('[data-slot="page-title-lede"]')).toHaveClass(
      'text-body',
      'text-muted-foreground'
    )
  })

  it('renders the lede under the title when there is one, and nothing when there is not', () => {
    const withLede = render(<PageTitle title='Sources' lede='Every source AltShelf indexes.' />)
    expect(screen.getByText('Every source AltShelf indexes.')).toBeInTheDocument()
    withLede.unmount()

    const without = render(<PageTitle title='Sources' />)
    expect(without.container.querySelector('[data-slot="page-title-lede"]')).toBeNull()
  })

  it('puts the trailing control in its own slot, so the search field can sit beside the title from sm', () => {
    const view = render(<PageTitle title='Apps' trailing={<input aria-label='Search apps' />} />)

    expect(
      view.container.querySelector('[data-slot="page-title-trailing"]')?.querySelector('input')
    ).toBeInTheDocument()
  })

  it('renders no trailing slot when there is no control, so nothing reserves the space', () => {
    const view = render(<PageTitle title='Apps' />)

    expect(view.container.querySelector('[data-slot="page-title-trailing"]')).toBeNull()
  })

  it('puts an accessory at the trailing end of the large title', () => {
    const view = render(<PageTitle title='Today' accessory={<button type='button'>Settings</button>} />)
    const row = view.container.querySelector('[data-slot="page-title-row"]')

    // Beside the title on every device, where the App Store has its account button; a trailing control goes under it on a
    // phone.
    expect(row).toHaveClass('flex', 'items-center', 'justify-between')
    expect(row?.firstElementChild).toBe(screen.getByRole('heading', { level: 1, name: 'Today' }))
    expect(row?.lastElementChild).toHaveAttribute('data-slot', 'page-title-accessory')
    expect(row?.lastElementChild).toContainElement(screen.getByRole('button', { name: 'Settings' }))
  })

  it('renders no accessory slot when there is none', () => {
    const view = render(<PageTitle title='Today' />)

    expect(view.container.querySelector('[data-slot="page-title-accessory"]')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(<PageTitle title='Apps' lede='Every app.' trailing={<input aria-label='Search apps' />} />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
