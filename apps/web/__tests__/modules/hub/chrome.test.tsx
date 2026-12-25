import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { HubChrome } from '@/modules/hub/chrome'
import { VisibleCategoriesProvider } from '@/modules/hub/visible-categories'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

/** One chrome per device class (redesign §4.1, §7.1): all three are in the markup, and CSS alone shows one. */
describe('the three chromes', () => {
  const at = (view: ReturnType<typeof render>, selector: string) => view.container.querySelector(selector)

  it('renders the phone tab bar, the tablet tab bar and the sidebar, each under its own device class', () => {
    const view = render(<HubChrome section='today'>x</HubChrome>)

    expect(at(view, '[data-slot="tab-bar"][data-placement="bottom"]')).toHaveClass('hidden', 'phone:flex')
    expect(at(view, '[data-slot="tab-bar"][data-placement="top"]')).toHaveClass('hidden', 'tablet:flex')
    expect(at(view, '[data-slot="storefront-sidebar"]')).toHaveClass('hidden', 'desktop:flex')
    // `cn` drops the `flex` of the bar's own that would otherwise beat `hidden`.
    for (const bar of view.container.querySelectorAll('[data-slot="tab-bar"]')) {
      expect(bar).not.toHaveClass('flex')
    }
  })

  it('has no menu bar', () => {
    const view = render(<HubChrome section='today'>x</HubChrome>)

    expect(at(view, '[data-slot="menu-bar"]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull()
  })

  it('makes the chrome root the one isolated group, and main a plain block', () => {
    // Glass over the page frosts the page's own wash, and the wash runs under the sidebar (redesign §4.2, rule 3).
    const view = render(<HubChrome section='today'>x</HubChrome>)

    expect(at(view, '[data-slot="hub-chrome"]')).toHaveClass('relative', 'isolate')
    expect(screen.getByRole('main')).not.toHaveClass('relative')
    expect(screen.getByRole('main').className).not.toMatch(/\bisolate\b|(^|\s|:)-?z-/)
  })

  it('starts the page below the status bar and the top bar, and ends it above the bottom one', () => {
    render(<HubChrome section='today'>x</HubChrome>)
    const main = screen.getByRole('main')

    expect(main).toHaveClass('phone:pt-[env(safe-area-inset-top)]', 'phone:pb-[calc(min(var(--spacing),4px)*28)]')
    // The top bar's own offset, its 48px and 24 of air: 92px where the status bar takes nothing.
    expect(main).toHaveClass('tablet:pt-[calc(max(var(--spacing)*5,env(safe-area-inset-top))+var(--spacing)*18)]')
  })

  for (const device of ['phone', 'tablet'] as const) {
    it(`names the four tabs and Search on a ${device}, and is the one navigation there`, () => {
      render(<HubChrome section='games'>x</HubChrome>, { device })
      const tabs = screen.getByRole('navigation')

      expect(tabs).toHaveAccessibleName('Tabs')
      expect(
        within(tabs)
          .getAllByRole('link')
          .map((link) => [link.textContent || link.getAttribute('aria-label'), link.getAttribute('href')])
      ).toEqual([
        ['Today', '/'],
        ['Apps', '/apps'],
        ['Games', '/games'],
        ['Sources', '/sources'],
        ['Search', '/search']
      ])
      expect(within(tabs).getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
    })

    it(`has no axe violations on a ${device}`, async () => {
      const view = render(<HubChrome section='today'>x</HubChrome>, { device })
      const results = await axe(view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
    })
  }

  it('puts the phone’s bar after the page, and the tablet’s before it', () => {
    const view = render(<HubChrome section='today'>x</HubChrome>)
    const main = screen.getByRole('main')
    const follows = (bar: Element | null) =>
      main.compareDocumentPosition(bar as Element) & Node.DOCUMENT_POSITION_FOLLOWING

    expect(follows(at(view, '[data-placement="bottom"]'))).toBeGreaterThan(0)
    expect(follows(at(view, '[data-placement="top"]'))).toBe(0)
  })

  it('lights Search and no tab on the search page', () => {
    render(<HubChrome section='search'>x</HubChrome>, { device: 'phone' })

    expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Apps' })).not.toHaveAttribute('aria-current')
  })

  it('lights Apps on a category', () => {
    render(<HubChrome category='utilities'>x</HubChrome>, { device: 'phone' })
    expect(screen.getByRole('link', { name: 'Apps' })).toHaveAttribute('aria-current', 'page')
  })
})

describe('the hub chrome', () => {
  it('names the four destinations §7.1 fixes in the sidebar', () => {
    render(<HubChrome section='today'>x</HubChrome>)

    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    // News is reached from Today.
    expect(
      within(sidebar)
        .getAllByRole('link')
        .map((link) => link.textContent)
    ).toEqual(['Today', 'Apps', 'Games', 'Sources'])
  })

  it('leads to the guide from the sidebar’s foot, and lights that alone on the guide', () => {
    const today = render(<HubChrome section='today'>x</HubChrome>)
    const link = () => screen.getByRole('link', { name: 'How installing works' })
    expect(link()).toHaveAttribute('href', '/guide')
    expect(link()).not.toHaveAttribute('aria-current')
    today.unmount()

    const guide = render(<HubChrome section='guide'>x</HubChrome>)
    expect([...guide.container.querySelectorAll('[aria-current="page"]')]).toEqual([link()])
  })

  it('has the way to the guide in the iPad’s panel too', async () => {
    const user = userEvent.setup()
    render(<HubChrome section='today'>x</HubChrome>, { device: 'tablet' })
    await user.click(screen.getByRole('button', { name: 'Show sidebar' }))
    const panel = await screen.findByRole('dialog')

    expect(within(panel).getByRole('link', { name: 'How installing works' })).toHaveAttribute('href', '/guide')
  })

  it('marks the current section for a screen reader', () => {
    render(<HubChrome section='sources'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(within(sidebar).getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
  })

  it('marks nothing current on a section it is not on', () => {
    render(<HubChrome section='today'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(within(sidebar).getByRole('link', { name: 'Sources' })).not.toHaveAttribute('aria-current')
  })

  it('marks nothing current at all on a page outside every section', () => {
    render(<HubChrome>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    for (const name of ['Today', 'Apps', 'Games', 'Sources']) {
      expect(within(sidebar).getByRole('link', { name })).not.toHaveAttribute('aria-current')
    }
  })

  it('puts the page inside the main landmark the skip link points at', () => {
    render(<HubChrome section='today'>the page</HubChrome>)

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(within(screen.getByRole('main')).getByText('the page')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(<HubChrome section='today'>x</HubChrome>)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** Milestone 4b (§19.6): the sidebar's search form and the Categories group, on the hub. */
describe('the hub chrome’s sidebar', () => {
  it('searches the whole catalogue from the sidebar', () => {
    render(<HubChrome section='today'>x</HubChrome>)

    expect(screen.getByRole('search', { name: 'Search apps and sources' })).toHaveAttribute('action', '/apps')
  })

  it('suggests in it once it is used, the categories first: no request is needed for those', async () => {
    const user = userEvent.setup()
    const categories = [{ id: 'utilities', count: 40 }] as const
    render(
      <VisibleCategoriesProvider categories={categories}>
        <HubChrome section='today'>x</HubChrome>
      </VisibleCategoriesProvider>
    )
    const form = screen.getByRole('search', { name: 'Search apps and sources' })
    await user.click(within(form).getByRole('searchbox'))
    const field = await within(form).findByRole('combobox', { name: 'Search apps and sources' })

    await user.type(field, 'uti')
    const found = await screen.findByRole('group', { name: 'Categories' })
    expect(within(found).getByRole('option', { name: 'Utilities' })).toHaveAttribute('href', '/categories/utilities')

    await user.clear(field)
    await user.type(field, 'gam')
    expect(await screen.findByRole('option', { name: 'Games' })).toHaveAttribute('href', '/games')
  })

  it('offers the five stores and every store in the lockup’s menu', async () => {
    const user = userEvent.setup()
    render(<HubChrome section='today'>x</HubChrome>)
    await user.click(screen.getByRole('button', { name: /^Store:/ }))

    expect((await screen.findAllByRole('menuitemradio')).map((item) => item.textContent)).toEqual([
      'Every store',
      'PAL',
      'Classic',
      'SideStore',
      'Feather',
      'LiveContainer'
    ])
  })

  it('lists the categories the provider says are visible, without games, and lights the one the page is', () => {
    const counts = [
      { id: 'utilities', count: 252 },
      { id: 'games', count: 137 },
      { id: 'photo-video', count: 18 }
    ]
    render(
      <VisibleCategoriesProvider categories={counts}>
        <HubChrome category='photo-video'>x</HubChrome>
      </VisibleCategoriesProvider>
    )
    const group = screen.getByRole('navigation', { name: 'Categories' })
    const sections = screen.getByRole('navigation', { name: 'Sections' })

    expect(
      within(group)
        .getAllByRole('link')
        .map((link) => link.textContent)
    ).toEqual(['Utilities', 'Photo & Video'])
    expect(within(group).getByRole('link', { name: 'Photo & Video' })).toHaveAttribute(
      'href',
      '/categories/photo-video'
    )
    expect(within(group).getByRole('link', { name: 'Photo & Video' })).toHaveAttribute('aria-current', 'page')
    expect(sections.querySelector('[aria-current="page"]')).toBeNull()
  })

  it('opens the settings from the sidebar’s foot, with the reader’s language and the site’s links', async () => {
    const user = userEvent.setup()
    render(<HubChrome section='sources'>x</HubChrome>, { pathname: '/sources' })

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    const sheet = await screen.findByRole('dialog', { name: 'Settings' })

    expect(within(sheet).getByRole('group', { name: 'Appearance' })).toBeInTheDocument()
    const languages = within(within(sheet).getByRole('list', { name: 'Language' })).getAllByRole('link')
    expect(languages.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['English (UK)', '/en-GB/sources'],
      ['Deutsch', '/de/sources'],
      ['Ελληνικά', '/el/sources'],
      ['Español', '/es/sources'],
      ['Français', '/fr/sources'],
      ['Português (Brasil)', '/pt-BR/sources']
    ])
    expect(within(sheet).getByRole('link', { name: 'About AltShelf' })).toHaveAttribute('href', '/about')
  })

  it('opens the store picker from the settings', async () => {
    const user = userEvent.setup()
    render(<HubChrome section='sources'>x</HubChrome>)

    await user.click(screen.getByRole('button', { name: 'Settings' }))
    const sheet = await screen.findByRole('dialog', { name: 'Settings' })
    await user.click(within(sheet).getByRole('button', { name: 'Store: Every store' }))
    const picker = await screen.findByRole('dialog', { name: 'Get opens' })

    // The stores alone: the settings under it have the rest.
    expect(within(picker).getAllByRole('radio')).toHaveLength(6)
    expect(within(picker).queryByRole('group', { name: 'Appearance' })).toBeNull()
    expect(within(picker).queryByRole('button', { name: 'Settings' })).toBeNull()
  })

  it('opens from the top bar on a tablet, as the same sidebar in a panel', async () => {
    const user = userEvent.setup()
    const view = render(<HubChrome section='today'>x</HubChrome>, { device: 'tablet' })
    const toggle = view.container.querySelector('[data-placement="top"] [data-slot="tab-bar-toggle"]') as HTMLElement

    await user.click(within(toggle).getByRole('button', { name: 'Show sidebar' }))
    const panel = await screen.findByRole('dialog', { name: 'Sidebar' })

    expect(within(panel).getByRole('navigation', { name: 'Sections' })).toBeInTheDocument()
    expect(within(panel).getByRole('search', { name: 'Search apps and sources' })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: /^Store:/ })).toBeInTheDocument()
    expect(within(panel).getByRole('button', { name: 'Settings' })).toBeInTheDocument()
  })
})

/** The page hands its large title in as `hero`, and the chrome renders it first inside `main`. */
describe('the hub chrome’s hero', () => {
  it('offers no back control, because a hub section is the top of something', () => {
    render(
      <HubChrome section='apps' hero={<h1>Apps</h1>}>
        x
      </HubChrome>
    )

    expect(screen.queryByRole('link', { name: 'Back' })).toBeNull()
  })

  it('puts the hero above the page, inside the main landmark', () => {
    render(
      <HubChrome section='apps' hero={<p>the hero</p>}>
        <p>the page</p>
      </HubChrome>
    )
    const main = screen.getByRole('main')

    const hero = within(main).getByText('the hero')
    const page = within(main).getByText('the page')
    expect(hero.compareDocumentPosition(page) & Node.DOCUMENT_POSITION_FOLLOWING).toBeGreaterThan(0)
  })
})

describe('the offline banner', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('stands between the large title and the page while there is no network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    render(
      <HubChrome section='today' hero={<h1>Today</h1>}>
        <p>the page</p>
      </HubChrome>
    )

    const words = within(screen.getByRole('main')).getByText('You’re offline. Showing what you saw last.')
    const order = (a: Element, b: Element) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING
    expect(order(screen.getByRole('heading', { name: 'Today' }), words)).toBeGreaterThan(0)
    expect(order(words, screen.getByText('the page'))).toBeGreaterThan(0)
  })

  it('is left out where the page says it itself', () => {
    render(
      <HubChrome isOfflinePage>
        <p>the page</p>
      </HubChrome>
    )

    // In the page alone: a toast's or a popover's announcer may still stand beside it in the document.
    expect(within(screen.getByRole('main')).queryByRole('status')).toBeNull()
  })
})
