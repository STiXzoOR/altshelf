import type * as React from 'react'
import { Home01Icon, Layers01Icon, News01Icon, Search01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { parseAsInteger, parseAsString, useQueryState } from 'nuqs'
import type { UrlUpdateEvent } from 'nuqs/adapters/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { SidebarSettingsRow, StorefrontSidebar } from '@/components/storefront/sidebar'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

const refresh = vi.fn()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))

/**
 * The sidebar is `apps.apple.com`'s navigation in a floating pane of glass (redesign §7.1): the store switcher at its
 * head, where the App Store has its platform switcher, the search field, the destinations, the groups, and the settings
 * at its foot. On a desktop it stands beside the page; on an iPad the same sidebar fills a panel.
 */

const ITEMS = [
  { href: '/', label: 'Home', icon: Home01Icon, current: true },
  { href: '/apps', label: 'Apps', icon: Search01Icon, badge: '42' },
  { href: '/news', label: 'News', icon: News01Icon }
]

const STORE = {
  label: 'Store',
  connective: 'for',
  failed: 'Couldn’t load this.',
  options: [
    { value: 'all', label: 'Every store', inPhrase: 'every store', icon: Layers01Icon },
    { value: 'pal', label: 'AltStore PAL', icon: Store01Icon }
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
      settings={<SidebarSettingsRow label='Settings' />}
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
  it('floats as a glass panel 12px from the window with 28px corners and no border', () => {
    const view = renderSidebar()
    const rail = sidebar(view.container)

    // `material-bar` rather than `material-glass`, whose fill leaves a quiet word unreadable over a black page.
    expect(rail).toHaveClass('material-bar', 'm-3', 'rounded-3xl', 'sticky', 'top-3', 'hidden', 'desktop:flex')
    // 236px and its margins are the 260 of `--dock`.
    expect(rail).toHaveClass('w-59', 'h-[calc(100dvh-var(--spacing)*6)]')
    expect(rail).not.toHaveClass('border-e')
  })

  it('stands over the page, whose own controls are positioned too', () => {
    const view = renderSidebar()

    expect(sidebar(view.container)).toHaveClass('z-40')
  })

  it('fills the panel it is put in and draws no second pane of glass there', () => {
    const view = renderSidebar({ variant: 'panel' })
    const root = sidebar(view.container)

    expect(root).toHaveClass('flex', 'h-full', 'w-full')
    // The panel starts 12px down, which is under an iPad's clock, so its first row starts 8 below that.
    expect(root).toHaveClass('pt-[max(var(--spacing)*4,calc(env(safe-area-inset-top)-var(--spacing)))]')
    for (const gone of ['hidden', 'sticky', 'm-3', 'w-59', 'z-40']) {
      expect(root, gone).not.toHaveClass(gone)
    }
    expect(root.outerHTML).not.toMatch(/material-/)
    // The registry's provider is the screen's height, which is more than the panel's.
    expect(view.container.querySelector('[data-slot="sidebar-wrapper"]')).toHaveClass('h-full', 'min-h-0')
  })
})

describe('the lockup', () => {
  it('puts the site name in a link home', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'AltShelf' })).toHaveAttribute('href', '/')
  })

  it('heads itself with the store switcher: the small mark, the wordmark, then "for every store ⌄"', () => {
    const view = renderSidebar()
    const lockup = view.container.querySelector('[data-slot="sidebar-lockup"]') as HTMLElement
    const parts = [
      ...lockup.querySelectorAll(
        '[data-slot="logo-mark"], [data-slot="brand-wordmark"], [data-slot="store-menu-trigger"]'
      )
    ]

    expect(parts.map((part) => part.getAttribute('data-slot'))).toEqual([
      'logo-mark',
      'brand-wordmark',
      'store-menu-trigger'
    ])
    expect(parts[0]).toHaveAttribute('data-variant', 'small')
    expect(parts[0]).toHaveAttribute('width', '28')
    expect(parts[2]).toHaveTextContent('for every store')
    expect(within(lockup).getByRole('link', { name: 'AltShelf' })).toContainElement(parts[0] as HTMLElement)
  })

  it('says the store in the label colour and its weight, which read on glass over any page', () => {
    renderSidebar()

    expect(screen.getByText('every store')).toHaveClass('font-semibold', 'text-foreground')
    expect(screen.getByText('for')).toHaveClass('text-foreground/75')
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
    expect(items.map((item) => item.textContent?.trim())).toEqual(['Every store', 'AltStore PAL'])
    expect(items[0]).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(items[1] as HTMLElement)
    // The store is a cookie the server reads (ADR 0043): the menu writes it and asks for the page again, and the
    // document carries no attribute for it.
    expect(document.cookie).toContain('altshelf-store=pal')
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(document.documentElement.dataset.store).toBeUndefined()
    expect(await screen.findByRole('button', { name: /AltStore PAL/ })).toBeInTheDocument()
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

  it('marks the section the reader is in, on the selected ground in semibold', () => {
    renderSidebar()
    const current = screen.getByRole('link', { name: 'Home' })

    expect(current).toHaveAttribute('aria-current', 'page')
    expect(current).toHaveAttribute('data-active')
    // A tenth of the label colour: the accent's fill leaves the glyph under 3:1 in dark.
    expect(current).toHaveClass('data-active:bg-foreground/10', 'data-active:font-semibold')
  })

  it('is a 34px row under a pointer and 44 under a finger, rounded at 17, its word at body size', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Home' })).toHaveClass(
      'h-8.5',
      'any-pointer-coarse:h-11',
      'rounded-xl',
      'px-2.5',
      'text-body'
    )
  })

  it('draws a destination’s glyph at 19px in the key colour, at the heavier stroke', () => {
    renderSidebar()
    const row = screen.getByRole('link', { name: 'Home' })
    const icon = row.querySelector('svg')

    // On the row, because the registry's own size for a glyph is a rule there and would beat the glyph's.
    expect(row).toHaveClass('[&_svg]:size-4.75')
    expect(icon).toHaveClass('text-primary')
    expect(icon).toHaveAttribute('stroke-width', '2')
  })

  it('lies on a quiet fill under the pointer', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Apps' })).toHaveClass('hover:bg-muted')
    expect(screen.getByRole('link', { name: 'Apps' })).not.toHaveClass('hover:bg-transparent')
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

  it('shows the source’s own group only inside a source', () => {
    const view = renderSidebar()

    expect(view.container.querySelector('[data-slot="sidebar-sections"]')).toBeNull()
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

  it("sets a group's label in footnote, semibold, as a quiet word that reads on glass", () => {
    renderSidebar({ categories: CATEGORIES })
    const label = screen.getByText('Categories')

    expect(label).toHaveAttribute('data-slot', 'sidebar-group-label')
    expect(label).toHaveClass('text-footnote', 'font-semibold', 'text-foreground/75')
  })

  it('draws a category smaller than a destination, with a quiet glyph', () => {
    renderSidebar({ categories: CATEGORIES })
    const row = screen.getByRole('link', { name: 'Utilities' })

    expect(row).toHaveClass('h-7.5', 'any-pointer-coarse:h-11', 'text-sm', '[&_svg]:size-4.25')
    expect(row.querySelector('svg')).toHaveClass('text-muted-foreground')
  })

  it('lists the categories as links into browse, marking the current one', () => {
    renderSidebar({ categories: CATEGORIES })

    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/apps?category=games')
    expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Utilities' })).not.toHaveAttribute('aria-current')
  })

  it('renders no categories when the caller gives none, or an empty list', () => {
    const none = renderSidebar()
    expect(screen.queryByText('Categories')).toBeNull()
    none.unmount()

    renderSidebar({ categories: { label: 'Categories', items: [] } })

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

  it('uses a plain fill for its search field, never glass inside glass', () => {
    renderSidebar({ search: SEARCH })
    const input = screen.getByRole('searchbox', { name: 'Search apps' })
    const field = input.closest('[data-slot="input-group"]')

    expect(field).toHaveClass('bg-foreground/6', 'rounded-full', 'h-9', 'any-pointer-coarse:h-11')
    expect(field?.className).not.toMatch(/material-|(^|\s)backdrop-/)
    // The secondary label is short of AA on this fill in dark.
    expect(input).toHaveClass('placeholder:text-foreground/75')
    // Under 16px an iPhone and an iPad zoom the page to the field.
    expect(input).toHaveClass('text-sm', 'any-pointer-coarse:text-base')
  })

  it('renders none when the caller gives none', () => {
    renderSidebar()

    expect(screen.queryByRole('search')).toBeNull()
  })
})

describe('the foot', () => {
  it('keeps Settings at its foot', () => {
    const view = renderSidebar({ categories: { label: 'Categories', items: ITEMS } })

    expect(sidebar(view.container).lastElementChild).toHaveAttribute('data-slot', 'sidebar-settings')
  })

  it('has the caller’s own link above Settings, as quiet as it is, and none without one', () => {
    const guide = { href: '/guide', label: 'How installing works', icon: News01Icon }
    const plain = renderSidebar()
    expect(screen.queryByRole('link', { name: 'How installing works' })).toBeNull()
    plain.unmount()

    const view = renderSidebar({ guide })
    const foot = within(view.container.querySelector<HTMLElement>('[data-slot="sidebar-settings"]')!)
    const link = foot.getByRole('link', { name: 'How installing works' })

    expect(link).toHaveAttribute('href', '/guide')
    expect(link).not.toHaveAttribute('aria-current')
    expect(link).toHaveClass('h-7.5', 'any-pointer-coarse:h-11', 'text-sm')
    expect(
      link.compareDocumentPosition(foot.getByRole('button', { name: 'Settings' })) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('lights that link on its own page', () => {
    renderSidebar({ guide: { href: '/guide', label: 'How installing works', icon: News01Icon, current: true } })

    expect(screen.getByRole('link', { name: 'How installing works' })).toHaveAttribute('aria-current', 'page')
  })

  it('draws Settings as a row of its own, that opens whatever the caller gives it', () => {
    renderSidebar()
    const row = screen.getByRole('button', { name: 'Settings' })

    expect(row).toHaveClass('h-7.5', 'any-pointer-coarse:h-11', 'text-sm')
    expect(row.querySelector('svg')).toHaveClass('text-muted-foreground')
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

  it('takes the words of the address the reader went back to, and forgets what was still to be sent', async () => {
    const user = userEvent.setup()
    function GoBack() {
      const [, setQuery] = useQueryState('q', parseAsString)
      return (
        <button type='button' onClick={() => void setQuery('delta')}>
          As Back does
        </button>
      )
    }
    renderSidebar({ search: SEARCH_FIELD }, { pathname: '/apps', searchParams: 'q=delta' }, <GoBack />)
    const field = screen.getByRole('searchbox', { name: 'Search apps' })
    await user.clear(field)
    await user.type(field, 'clip')
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(field).toHaveValue('clip')
    await user.type(field, 's')

    fireEvent.click(screen.getByRole('button', { name: 'As Back does' }))

    await waitFor(() => expect(field).toHaveValue('delta'))
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(field).toHaveValue('delta')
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

  it('forgets the kind that was chosen once the field is empty, and keeps it from one word to the next', async () => {
    const user = userEvent.setup()
    const updates: UrlUpdateEvent[] = []
    renderSidebar(
      { search: SEARCH_FIELD },
      { pathname: '/apps', searchParams: 'q=delta&show=sources', onUrlUpdate: (event) => updates.push(event) }
    )
    const field = screen.getByRole('searchbox', { name: 'Search apps' })

    await user.type(field, 's')
    await waitFor(() => expect(updates.at(-1)?.searchParams.get('q')).toBe('deltas'))
    expect(updates.at(-1)?.searchParams.get('show')).toBe('sources')

    await user.clear(field)
    await waitFor(() => expect(updates.at(-1)?.searchParams.get('q')).toBeNull())
    expect(updates.at(-1)?.searchParams.get('show')).toBeNull()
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
