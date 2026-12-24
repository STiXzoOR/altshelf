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

  it('starts where the approved title does on each device, inside the room the chrome leaves, with the lede beneath', () => {
    const view = render(<PageTitle title='Apps' lede='Every app.' />)

    expect(view.container.querySelector('[data-slot="page-title"]')).toHaveClass(
      'pb-2.75',
      // An iPhone: 20px from the top, or 8 under the clock, which `CONTENT_CLEARANCE` has already cleared.
      'phone:pt-[max(var(--spacing)*2,calc(var(--spacing)*5-env(safe-area-inset-top)))]',
      // An iPad: 96px, 92 of them the chrome's.
      'tablet:pt-1',
      'desktop:pt-9'
    )
    expect(view.container.querySelector('[data-slot="page-title-lede"]')).toHaveClass(
      'text-body',
      'text-muted-foreground'
    )
  })

  it('has a line over the title where there is one to say, which is no heading', () => {
    const view = render(<PageTitle title='Today' eyebrow='Wednesday 23 December' />)
    const eyebrow = view.container.querySelector('[data-slot="page-title-eyebrow"]')

    expect(eyebrow).toHaveTextContent('Wednesday 23 December')
    expect(eyebrow).toHaveClass('text-callout', 'font-semibold', 'uppercase', 'text-muted-foreground')
    const heading = screen.getByRole('heading', { level: 1, name: 'Today' })
    expect((eyebrow as Element).compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0)
  })

  it('has a way back above the title where the page has one above it, and none on a desktop, whose sidebar says where', () => {
    render(<PageTitle title='Utilities' back={{ href: '/apps', label: 'Back' }} />, { device: 'phone' })
    const back = screen.getByRole('link', { name: 'Back' })
    const heading = screen.getByRole('heading', { level: 1 })

    expect(back).toHaveAttribute('href', '/apps')
    // 44px to a finger.
    expect(back).toHaveClass('size-11', 'material-glass', 'desktop:hidden')
    expect(back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0)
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

  it('starts a trailing control at the start where it stands under the title, and ends it at the end beside it', () => {
    const view = render(<PageTitle title='Sources' trailing='Submit' accessory='Every store' />, { device: 'tablet' })

    expect(view.container.querySelector('[data-slot="page-title-trailing"]')).toHaveClass('desktop:justify-end')
    expect(view.container.querySelector('[data-slot="page-title-trailing"]')).not.toHaveClass('sm:justify-end')
  })

  it('renders no trailing slot when there is no control, so nothing reserves the space', () => {
    const view = render(<PageTitle title='Apps' />)

    expect(view.container.querySelector('[data-slot="page-title-trailing"]')).toBeNull()
  })

  it('puts an accessory at the trailing end of the large title', () => {
    const view = render(<PageTitle title='Today' accessory={<button type='button'>Every store</button>} />, {
      device: 'phone'
    })
    const row = view.container.querySelector('[data-slot="page-title-row"]')

    expect(row).toHaveClass('flex', 'items-end', 'gap-4')
    expect(row?.firstElementChild).toBe(screen.getByRole('heading', { level: 1, name: 'Today' }))
    expect(row?.lastElementChild).toHaveAttribute('data-slot', 'page-title-accessory')
    expect(row?.lastElementChild).toContainElement(screen.getByRole('button', { name: 'Every store' }))
  })

  it('gives the accessory what the title leaves, so that is the first to give way and the title wraps last', () => {
    const view = render(<PageTitle title='Today' accessory={<button type='button'>Every store</button>} />)

    // A container of its own, which is how the pill knows to drop its name. It never shrinks under the pill's 60px.
    expect(view.container.querySelector('[data-slot="page-title-accessory"]')).toHaveClass(
      '@container/accessory',
      'grow',
      'shrink-0',
      'basis-15',
      'justify-end'
    )
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveClass('grow', 'shrink-0')
  })

  it('has no accessory on a desktop, whose sidebar has the same control', () => {
    render(<PageTitle title='Today' accessory={<button type='button'>Every store</button>} />, { device: 'desktop' })

    expect(screen.queryByRole('button', { name: 'Every store' })).toBeNull()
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
