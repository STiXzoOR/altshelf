import type * as React from 'react'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { NotForYourStore } from '@/components/storefront/not-for-your-store'
import { storeNamedIn } from '@/modules/shell/store-cookie'
import { rememberStore } from '@/modules/shell/store-memory'
import { StoreNews } from '@/modules/shell/store-news'
import { render } from '../../helpers/render'
import { chooseStore } from '../../helpers/store'

const refresh = vi.fn<() => void>()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))
vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

const PAL = { id: 'pal', name: 'AltStore PAL', switchLabel: 'Switch to AltStore PAL' } as const
const CLASSIC = { id: 'classic', name: 'AltStore Classic', switchLabel: 'Switch to AltStore Classic' } as const

beforeEach(() => {
  chooseStore('sidestore')
  refresh.mockClear()
})

describe('not for your store', () => {
  it('says so, and switches to the one store that can with one press', async () => {
    render(<NotForYourStore line='Not available on SideStore' stores={[PAL]} />)

    expect(screen.getByText('Not available on SideStore')).toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Switch to AltStore PAL' })
    expect(button).toHaveTextContent('Switch to AltStore PAL')
    await userEvent.click(button)

    expect(storeNamedIn(document.cookie)).toBe('pal')
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('has a press for each where there are more, by its name alone, and says the whole of it to a listener', () => {
    render(<NotForYourStore line='Not available on SideStore' stores={[PAL, CLASSIC]} />)
    const buttons = screen.getAllByRole('button')

    expect(buttons.map((button) => button.textContent)).toEqual(['AltStore PAL', 'AltStore Classic'])
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([PAL.switchLabel, CLASSIC.switchLabel])
  })

  it('leads to the source where nobody can tell which store can', () => {
    render(
      <NotForYourStore
        line='AltShelf can’t tell'
        stores={[]}
        source={{ href: '/sources/stix', label: 'See its source' }}
      />
    )

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('link', { name: 'See its source' })).toHaveAttribute('href', '/sources/stix')
    // The look of a switch, whose word is heavier than a button's own.
    expect(screen.getByRole('link')).toHaveClass('font-bold')
    expect(screen.getByRole('link')).not.toHaveClass('font-medium')
  })

  it('keeps two rows of switches out of each other’s reach', () => {
    const view = render(<NotForYourStore line='Not available on SideStore' stores={[PAL, CLASSIC]} />)

    // 30 tall, and 8 more to a finger on each side.
    expect(view.container.querySelector('[data-slot="not-for-your-store"]')).toHaveClass('gap-y-4')
  })

  it('is its line alone where no store can', () => {
    render(<NotForYourStore line='No store can install it' stores={[]} />)

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('is read out on the page a switch brings, by a region that was there before it', () => {
    const page = (what: React.ReactNode) => (
      <>
        <StoreNews />
        {what}
      </>
    )
    const other = <NotForYourStore key='other' line='Not available on Feather' stores={[PAL]} />
    const view = render(page(<NotForYourStore line='Not available on SideStore' stores={[PAL]} />))
    const region = screen.getByRole('status')
    // Not on a page that was opened: it is read there in its place.
    expect(region).toBeEmptyDOMElement()

    act(() => rememberStore('feather'))
    view.rerender(page(other))
    expect(screen.getByRole('status')).toBe(region)
    expect(region).toHaveTextContent('Not available on Feather')

    act(() => rememberStore('pal'))
    view.rerender(page(null))
    expect(region).toBeEmptyDOMElement()
  })

  it('leaves nothing behind for the next page', () => {
    const view = render(
      <>
        <StoreNews />
        <NotForYourStore key='before' line='Not available on SideStore' stores={[PAL]} />
      </>
    )
    act(() => rememberStore('feather'))
    view.rerender(
      <>
        <StoreNews />
        <NotForYourStore key='after' line='Not available on Feather' stores={[PAL]} />
      </>
    )
    expect(screen.getByRole('status')).toHaveTextContent('Not available on Feather')

    view.rerender(
      <>
        <StoreNews />
        <p>Another page</p>
      </>
    )
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('is not read out on another page, long after a switch', () => {
    const view = render(<StoreNews />)
    act(() => rememberStore('feather'))
    window.history.replaceState(null, '', '/apps/other')
    view.rerender(
      <>
        <StoreNews />
        <NotForYourStore line='Not available on Feather' stores={[PAL]} />
      </>
    )

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    window.history.replaceState(null, '', '/')
  })

  it('has no axe violations', async () => {
    const view = render(<NotForYourStore line='Not available on SideStore' stores={[PAL, CLASSIC]} />)

    expect((await axe(view.container)).violations).toEqual([])
  })
})
