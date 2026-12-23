import type * as React from 'react'
import { Home01Icon, Layers01Icon, News01Icon, Search01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs'
import type { UrlUpdateEvent } from 'nuqs/adapters/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

const refresh = vi.fn()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))

/**
 * The sidebar is `apps.apple.com`'s navigation (spec §20.5): the lockup with the store menu where the App Store
 * has its platform switcher, the bordered search field, the rows at the App Store's geometry, the groups, and the
 * appearance control at the foot. It appears from `sm`, as the App Store's does.
 */

const ITEMS = [
  { href: '/', label: 'Home', icon: Home01Icon, current: true },
  { href: '/apps', label: 'Apps', icon: Search01Icon, badge: '42' },
  { href: '/news', label: 'News', icon: News01Icon }
]

const STORE = {
  label: 'Store',
  connective: 'for',
  options: [
    { value: 'all', label: 'every store', icon: Layers01Icon },
    { value: 'pal', label: 'AltStore PAL', icon: Store01Icon }
  ]
} as const

const APPEARANCE = {
  label: 'Appearance',
  options: [
    { value: 'system', label: 'System' },
    { value: 'dark', label: 'Dark' }
  ]
} as const

interface RenderSidebarOptions {
  searchParams?: string
  pathname?: string
  onUrlUpdate?: (event: UrlUpdateEvent) => void
}

function renderSidebar(
  overrides: Record<string, unknown> = {},
  options: RenderSidebarOptions = {},
  children: React.ReactNode = <p>page</p>
) {
  return render(
    <StorefrontSidebar
      homeHref='/'
      name='AltShelf'
      navLabel='Primary'
      items={ITEMS}
      store={STORE}
      appearance={APPEARANCE}
      {...overrides}
    >
      {children}
    </StorefrontSidebar>,
    options
  )
}

const SEARCH_FIELD = { label: 'Search apps', placeholder: 'Search', action: '/apps', path: '/apps' }

/** What an island bound to the address sees, so a test can tell a search from a navigation. */
function QueryEcho() {
  const [query] = useQueryState('q', parseAsString.withDefault(''))
  const [page] = useQueryState('page', parseAsInteger.withDefault(1))
  return (
    <output data-testid='query'>
      {query}|{page}
    </output>
  )
}

function sidebar(container: HTMLElement): HTMLElement {
  const root = container.querySelector('[data-slot="storefront-sidebar"]')
  if (root === null) {
    throw new Error('no sidebar rendered')
  }
  return root as HTMLElement
}

beforeEach(() => {
  localStorage.clear()
  stubMatchMediaAtWidth(1280)
})
afterEach(() => vi.unstubAllGlobals())

describe('the shell', () => {
  it('is 260px wide, on the sidebar ground, with a hairline on its inline end, and appears from sm', () => {
    const view = renderSidebar()

    expect(sidebar(view.container)).toHaveClass('w-65', 'hidden', 'sm:flex', 'border-e', 'border-sidebar-border')
    expect(sidebar(view.container)).not.toHaveClass('lg:flex')
  })
})

describe('the shell as a drawer', () => {
  it('fills the sheet it is opened in on a phone: no sticky, no hidden, the full width', () => {
    const view = renderSidebar({ variant: 'drawer' })
    const root = sidebar(view.container)

    expect(root).toHaveClass('flex', 'w-full', 'h-full')
    expect(root).not.toHaveClass('hidden', 'sticky', 'sm:flex', 'w-65')
  })
})

describe('the lockup', () => {
  it('puts the site name in a link home', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'AltShelf' })).toHaveAttribute('href', '/')
  })

  it("reads '<name> for <store>' with a menu on the store, as the App Store's 'App Store for iPhone' does", () => {
    renderSidebar()
    const trigger = screen.getByRole('button', { name: /every store/ })

    expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
    expect(trigger).toHaveTextContent('for every store')
    expect(trigger.querySelector('svg')).not.toBeNull()
  })

  it('opens a menu of the stores with the current one checked, and choosing one writes the cookie and refreshes', async () => {
    renderSidebar()
    fireEvent.click(screen.getByRole('button', { name: /every store/ }))

    const items = await screen.findAllByRole('menuitemradio')
    expect(items.map((item) => item.textContent?.trim())).toEqual(['every store', 'AltStore PAL'])
    expect(items[0]).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(items[1] as HTMLElement)
    // The store is a cookie the server reads (ADR 0043): the menu writes it and asks for the page again, and the
    // document carries no attribute for it.
    expect(document.cookie).toContain('altshelf-store=pal')
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(document.documentElement.dataset.store).toBeUndefined()
    expect(await screen.findByRole('button', { name: /AltStore PAL/ })).toBeInTheDocument()
  })

  it('fills the drawer it is given and no more, so its foot is not cut off under the bar (2026-09-07)', () => {
    const view = renderSidebar({ variant: 'drawer' })
    const wrapper = view.container.querySelector('[data-slot="sidebar-wrapper"]')

    // The registry's provider is `min-h-svh`, the whole viewport; inside a drawer that starts under a 44px bar the
    // appearance control at the foot sat 44px below the screen's edge.
    expect(wrapper).toHaveClass('h-full', 'min-h-0')
  })

  it('no longer lists the stores as a group of rows in the body', () => {
    const view = renderSidebar()

    expect(screen.queryByRole('group', { name: 'Store' })).toBeNull()
    expect(view.container.querySelector('[data-slot="sidebar-store"]')).toBeNull()
  })
})

describe('the rows', () => {
  it('names its navigation, so it is one landmark among several rather than "navigation"', () => {
    renderSidebar()

    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
  })

  it('marks the section the reader is in, on the selected ground at medium weight', () => {
    renderSidebar()
    const current = screen.getByRole('link', { name: 'Home' })

    expect(current).toHaveAttribute('aria-current', 'page')
    expect(current).toHaveAttribute('data-active')
  })

  it("is the App Store's row: 32px, rounded at 6, 4px of padding, the label at title-3", () => {
    renderSidebar()
    const row = screen.getByRole('link', { name: 'Home' })

    expect(row).toHaveClass('h-8', 'rounded-sm', 'p-1', 'text-title-3')
    expect(row).not.toHaveClass('rounded-md', 'rounded-xl')
  })

  it('draws the glyph in a 24px box at 20px in the key colour, at the heavier stroke', () => {
    renderSidebar()
    const row = screen.getByRole('link', { name: 'Home' })
    const icon = row.querySelector('svg')

    expect(icon).toHaveAttribute('width', '20')
    expect(icon).toHaveAttribute('stroke-width', '2')
    expect(icon).toHaveClass('text-primary')
    expect(icon?.parentElement).toHaveClass('size-6')
  })

  it("shows no ground under the pointer, as the App Store's rows do not — only the selected row has one", () => {
    renderSidebar()

    const row = screen.getByRole('link', { name: 'Apps' })
    expect(row).toHaveClass(
      'hover:bg-transparent',
      'hover:text-sidebar-foreground',
      'data-active:hover:bg-sidebar-accent'
    )
  })

  it('carries a count beside a section that has one', () => {
    const view = renderSidebar()

    expect(view.container.querySelector('[data-slot="sidebar-menu-badge"]')).toHaveTextContent('42')
  })

  it('lists one source’s own sections under the hub’s, named for the source, when the page is inside one', () => {
    const view = renderSidebar({
      sections: {
        label: 'STiX Apps',
        items: [
          { href: '/sources/stix', label: 'Overview', icon: Home01Icon, current: true },
          { href: '/sources/stix/apps', label: 'Apps', icon: Search01Icon, badge: '3 apps' }
        ]
      }
    })

    const group = view.container.querySelector('[data-slot="sidebar-sections"]') as HTMLElement
    expect(group).not.toBeNull()
    expect(group).toHaveTextContent('STiX Apps')
    expect(within(group).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
    expect(within(group).getByRole('link', { name: 'Apps' })).toHaveAttribute('href', '/sources/stix/apps')
    expect(group).toHaveTextContent('3 apps')
  })
})

describe('the groups', () => {
  const CATEGORIES = {
    label: 'Categories',
    items: [
      { href: '/apps?category=games', label: 'Games', icon: Search01Icon, current: true },
      { href: '/apps?category=utilities', label: 'Utilities', icon: Search01Icon }
    ]
  }

  it("sets a group's label as the App Store does: footnote, semibold, secondary", () => {
    renderSidebar({ categories: CATEGORIES })
    const label = screen.getByText('Categories')

    expect(label).toHaveAttribute('data-slot', 'sidebar-group-label')
    expect(label).toHaveClass('text-footnote', 'font-semibold', 'text-muted-foreground')
  })

  it('lists the categories as links into browse, marking the current one', () => {
    renderSidebar({ categories: CATEGORIES })

    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/apps?category=games')
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Utilities' })).not.toHaveAttribute('aria-current')
  })

  it('renders no categories when the caller gives none', () => {
    renderSidebar()

    expect(screen.queryByText('Categories')).toBeNull()
  })
})

describe('the search field', () => {
  const SEARCH = { label: 'Search apps', placeholder: 'Search', action: '/apps', path: '/apps' }

  it('submits the query to the caller’s destination, JavaScript or not', () => {
    renderSidebar({ search: SEARCH })
    const form = screen.getByRole('search', { name: 'Search apps' })

    expect(form).toHaveAttribute('action', '/apps')
    expect(form).toHaveAttribute('method', 'get')
    const input = screen.getByRole('searchbox', { name: 'Search apps' })
    expect(input).toHaveAttribute('name', 'q')
    expect(input).toHaveAttribute('placeholder', 'Search')
  })

  it("is the App Store's field: white, or a step up from a dark sidebar, a hairline, rounded at 4, 32px tall, 12px type, a 12px glass", () => {
    const view = renderSidebar({ search: SEARCH })
    const input = screen.getByRole('searchbox', { name: 'Search apps' })
    const field = input.closest('[data-slot="input-group"]')

    expect(field).toHaveClass('bg-card', 'dark:bg-muted', 'border-input', 'rounded-xs', 'h-8')
    expect(input).toHaveClass('text-callout')
    expect(view.container.querySelector('[data-slot="sidebar-search"] svg')).toHaveAttribute('width', '12')
  })

  it('renders none when the caller gives none', () => {
    renderSidebar()

    expect(screen.queryByRole('search')).toBeNull()
  })
})

describe('the foot', () => {
  it('offers the appearance control', () => {
    renderSidebar()

    expect(screen.getByRole('group', { name: 'Appearance' })).toBeInTheDocument()
  })

  it('renders the project link only when there is one, and opens it safely', () => {
    renderSidebar({ linkHref: 'https://example.invalid', linkLabel: 'GitHub' })

    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute('rel', 'noopener noreferrer')
  })
})

describe("the header's rhythm", () => {
  it("is the App Store's: a 55px lockup row, the search in an 11px band, the rows 9px under it", () => {
    const view = renderSidebar({ search: SEARCH_FIELD })

    expect(view.container.querySelector('[data-slot="sidebar-lockup"]')).toHaveClass('h-13.75', 'justify-center')
    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveClass('py-2.75')
    expect(view.container.querySelector('[data-slot="sidebar-content"]')).toHaveClass('pt-2.25')
  })
})

describe('a group label', () => {
  it("sits 15px under the row above in a 21px box, as the App Store's group header, so its rows begin 33 under it", () => {
    const view = renderSidebar({
      categories: { label: 'Categories', items: [{ href: '/apps?category=games', label: 'Games', icon: Search01Icon }] }
    })

    const label = view.container.querySelector('[data-slot="sidebar-group-label"]')
    expect(label).toHaveClass('pt-4.75', 'pb-1', 'text-footnote', 'font-semibold')
    expect(label).not.toHaveClass('pt-6')
  })
})

describe('the search field on the Apps page', () => {
  it('says when the client has taken it over, so a test can wait before it types', () => {
    renderSidebar({ search: SEARCH_FIELD }, { pathname: '/apps' })

    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveAttribute('data-hydrated', 'true')
  })

  it('carries the query the page was reached on', () => {
    renderSidebar({ search: SEARCH_FIELD }, { searchParams: 'q=delta', pathname: '/apps' })

    expect(screen.getByRole('searchbox', { name: 'Search apps' })).toHaveValue('delta')
  })

  it('searches as the reader types, through the address, without leaving the page', async () => {
    const user = userEvent.setup()
    renderSidebar({ search: SEARCH_FIELD }, { pathname: '/apps' }, <QueryEcho />)

    await user.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'delta')

    await waitFor(() => expect(screen.getByTestId('query')).toHaveTextContent('delta|1'))
  })

  it('returns to the first page as the reader types, rather than showing page three of a new search', async () => {
    const user = userEvent.setup()
    renderSidebar({ search: SEARCH_FIELD }, { pathname: '/apps', searchParams: 'page=3' }, <QueryEcho />)
    expect(screen.getByTestId('query')).toHaveTextContent('|3')

    await user.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'delta')

    await waitFor(() => expect(screen.getByTestId('query')).toHaveTextContent('delta|1'))
  })

  it('types shallowly: a keystroke changes the address without asking the server for the page', async () => {
    const user = userEvent.setup()
    const updates: UrlUpdateEvent[] = []
    renderSidebar({ search: SEARCH_FIELD }, { pathname: '/apps', onUrlUpdate: (event) => updates.push(event) })

    await user.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'd')

    await waitFor(() => expect(updates.length).toBeGreaterThan(0))
    expect(updates.at(-1)?.options.shallow).toBe(true)
  })

  it('clears with a full navigation, so the server brings the Apps page back with its shelves (2026-09-07)', async () => {
    // A reader who arrived at `?q=delta` was never handed the shelves; a shallow clear left them a list of the whole
    // catalogue with no way through it. Leaving the address to the server renders the front as a fresh visit does.
    const user = userEvent.setup()
    const updates: UrlUpdateEvent[] = []
    renderSidebar(
      { search: SEARCH_FIELD },
      { pathname: '/apps', searchParams: 'q=delta', onUrlUpdate: (event) => updates.push(event) }
    )

    await user.clear(screen.getByRole('searchbox', { name: 'Search apps' }))

    await waitFor(() => expect(updates.at(-1)?.options.shallow).toBe(false))
    expect(updates.at(-1)?.searchParams.get('q')).toBeNull()
  })

  it('is a plain GET to the Apps page from anywhere else, so it works before hydration', async () => {
    const user = userEvent.setup()
    renderSidebar({ search: SEARCH_FIELD }, { pathname: '/sources' }, <QueryEcho />)

    await user.type(screen.getByRole('searchbox', { name: 'Search apps' }), 'delta')
    await new Promise((resolve) => setTimeout(resolve, 200))

    expect(screen.getByTestId('query')).toHaveTextContent('|1')
    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveAttribute('action', '/apps')
  })
})

describe('accessibility', () => {
  it('has no axe violations with everything', async () => {
    const view = renderSidebar({
      linkHref: 'https://example.invalid',
      linkLabel: 'GitHub',
      search: { label: 'Search apps', placeholder: 'Search', action: '/apps' },
      categories: {
        label: 'Categories',
        items: [{ href: '/apps?category=games', label: 'Games', icon: Search01Icon }]
      }
    })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
