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

describe('the hub chrome', () => {
  it('names the four destinations §7.1 fixes', () => {
    render(<HubChrome section='home'>x</HubChrome>)

    for (const label of ['Today', 'Apps', 'Sources', 'News']) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThan(0)
    }
  })

  it('offers settings as a sheet rather than a page, because there is no settings page', () => {
    render(<HubChrome section='home'>x</HubChrome>)

    // A link would promise a route that does not exist. `aria-haspopup` is what tells a reader which it is.
    expect(screen.getAllByRole('button', { name: 'Settings' })[0]).toHaveAttribute('aria-haspopup', 'dialog')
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

  it('lists the eight categories as links into browse, in the reader’s words', () => {
    render(<HubChrome section='home'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Categories' })

    expect(within(sidebar).getAllByRole('link')).toHaveLength(8)
    expect(within(sidebar).getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/apps?category=games')
    expect(within(sidebar).getByRole('link', { name: 'Photo & Video' })).toHaveAttribute(
      'href',
      '/apps?category=photo-video'
    )
  })
})

/**
 * The phone's nav bar, on the hub as well as on a storefront (§19.6): the page hands its large title in as `hero`,
 * the chrome puts the sentinel under it, and the bar takes the title over once it has scrolled away — one
 * mechanism, two chromes.
 */
describe('the hub chrome’s nav bar', () => {
  it('renders the bar with the page’s title, kept from a reader until the large title has gone', () => {
    const view = render(
      <HubChrome section='apps' title='Apps' hero={<h1>Apps</h1>}>
        the page
      </HubChrome>
    )
    const bar = view.container.querySelector('[data-slot="nav-bar"]')

    expect(bar).not.toBeNull()
    expect(bar?.querySelector('[data-slot="nav-bar-title"]')).toHaveAttribute('aria-hidden', 'true')
    expect(bar?.querySelector('[data-slot="nav-bar-title"]')).toHaveTextContent('Apps')
  })

  it('offers no back control, because a hub section is the top of something', () => {
    render(
      <HubChrome section='apps' title='Apps' hero={<h1>Apps</h1>}>
        x
      </HubChrome>
    )

    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull()
  })

  it('puts the hero above the page, inside the main landmark, with the bar’s clearance below lg', () => {
    render(
      <HubChrome section='apps' title='Apps' hero={<p>the hero</p>}>
        <p>the page</p>
      </HubChrome>
    )
    const main = screen.getByRole('main')

    expect(main).toHaveClass('pt-11', 'sm:pt-0')
    const hero = within(main).getByText('the hero')
    const page = within(main).getByText('the page')
    expect(hero.compareDocumentPosition(page) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0)
  })

  it('renders no bar for a page that has not given it a title, so nothing is announced twice', () => {
    const view = render(<HubChrome section='home'>x</HubChrome>)

    expect(view.container.querySelector('[data-slot="nav-bar"]')).toBeNull()
    expect(screen.getByRole('main')).not.toHaveClass('pt-11')
  })
})

describe('the settings sheet’s cost', () => {
  it('mounts the sheet only once a reader opens it, so a page that never does hydrates none of it', async () => {
    render(<HubChrome section='home'>content</HubChrome>)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: 'Settings' })[0] as HTMLElement)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })
})
