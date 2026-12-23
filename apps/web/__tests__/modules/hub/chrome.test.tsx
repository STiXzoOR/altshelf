import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { HubChrome } from '@/modules/hub/chrome'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

describe("the phone chrome, which is the website's", () => {
  it('shows the menu bar with the wordmark and a drawer holding the sidebar, and no tab bar or nav bar', async () => {
    const user = userEvent.setup()
    const view = render(<HubChrome section='home'>x</HubChrome>)

    expect(view.container.querySelector('[data-slot="menu-bar"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="tab-bar"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="nav-bar"]')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog.querySelector('[data-slot="storefront-sidebar"]')).not.toBeNull()
    expect(dialog.querySelector('[data-slot="sidebar-search"]')).not.toBeNull()
  })
})

describe('the hub chrome', () => {
  it('names the four destinations §7.1 fixes', () => {
    render(<HubChrome section='home'>x</HubChrome>)

    for (const label of ['Today', 'Apps', 'Sources', 'News']) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThan(0)
    }
  })

  it('marks the current section for a screen reader', () => {
    render(<HubChrome section='sources'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(within(sidebar).getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
  })

  it('marks nothing current on a section it is not on', () => {
    render(<HubChrome section='home'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(within(sidebar).getByRole('link', { name: 'News' })).not.toHaveAttribute('aria-current')
  })

  it('marks nothing current at all on a page outside every section', () => {
    render(<HubChrome>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    for (const name of ['Today', 'Apps', 'Sources', 'News']) {
      expect(within(sidebar).getByRole('link', { name })).not.toHaveAttribute('aria-current')
    }
  })

  it('puts the page inside the main landmark the skip link points at', () => {
    render(<HubChrome section='home'>the page</HubChrome>)

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(within(screen.getByRole('main')).getByText('the page')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(<HubChrome section='home'>x</HubChrome>)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** Milestone 4b (§19.6): the sidebar's search form and the Categories group, on the hub. */
describe('the hub chrome’s sidebar', () => {
  it('searches the whole catalogue from the sidebar', () => {
    render(<HubChrome section='home'>x</HubChrome>)

    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveAttribute('action', '/apps')
  })

  it('offers the five stores and every store in the lockup’s menu', async () => {
    const user = userEvent.setup()
    render(<HubChrome section='home'>x</HubChrome>)
    await user.click(screen.getByRole('button', { name: /^Store:/ }))

    expect((await screen.findAllByRole('menuitemradio')).map((item) => item.textContent)).toEqual([
      'every store',
      'PAL',
      'Classic',
      'SideStore',
      'Feather',
      'LiveContainer'
    ])
  })

  it('lists the eight categories as links into their pages, in the reader’s words', () => {
    render(<HubChrome section='home'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Categories' })

    expect(within(sidebar).getAllByRole('link')).toHaveLength(8)
    expect(within(sidebar).getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/categories/games')
    expect(within(sidebar).getByRole('link', { name: 'Photo & Video' })).toHaveAttribute(
      'href',
      '/categories/photo-video'
    )
  })
})

/**
 * The phone's nav bar, on the hub as well as on a storefront (§19.6): the page hands its large title in as `hero`,
 * the chrome renders it first inside `main`, under the phone's menu bar and beside the sidebar from `sm`.
 */
describe('the hub chrome’s hero', () => {
  it('offers no back control, because a hub section is the top of something', () => {
    render(
      <HubChrome section='apps' hero={<h1>Apps</h1>}>
        x
      </HubChrome>
    )

    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull()
  })

  it('puts the hero above the page, inside the main landmark, after the menu bar, with no clearance to pay', () => {
    const view = render(
      <HubChrome section='apps' hero={<p>the hero</p>}>
        <p>the page</p>
      </HubChrome>
    )
    const main = screen.getByRole('main')

    expect(main).not.toHaveClass('pt-11', 'pb-24')
    const bar = view.container.querySelector('[data-slot="menu-bar"]') as Element
    expect(bar.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0)
    const hero = within(main).getByText('the hero')
    const page = within(main).getByText('the page')
    expect(hero.compareDocumentPosition(page) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0)
  })
})
