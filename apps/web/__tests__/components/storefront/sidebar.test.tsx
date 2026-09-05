import { Home01Icon, Layers01Icon, News01Icon, Search01Icon, Store01Icon } from '@hugeicons/core-free-icons'
import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { StorefrontSidebar } from '@/components/storefront/sidebar'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** The desktop lockup: name, primary navigation, the store switch, appearance, and the project's link. */

const ITEMS = [
  { href: '/', label: 'Home', icon: Home01Icon, current: true },
  { href: '/apps', label: 'Apps', icon: Search01Icon, badge: '42' },
  { href: '/news', label: 'News', icon: News01Icon }
]

const STORE = {
  label: 'Store',
  options: [
    { value: 'all', label: 'All stores', icon: Layers01Icon },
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

function renderSidebar(overrides: Record<string, unknown> = {}) {
  return render(
    <StorefrontSidebar
      homeHref='/'
      name='STiX Apps'
      navLabel='Primary'
      items={ITEMS}
      store={STORE}
      appearance={APPEARANCE}
      {...overrides}
    >
      <p>page</p>
    </StorefrontSidebar>
  )
}

beforeEach(() => {
  localStorage.clear()
  stubMatchMediaAtWidth(1280)
})
afterEach(() => vi.unstubAllGlobals())

describe('storefront sidebar', () => {
  it('puts the source name in a link home', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', '/')
  })

  it('names its navigation, so it is one landmark among several rather than "navigation"', () => {
    renderSidebar()

    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
  })

  it('marks the section the reader is in', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  })

  it('carries a count beside a section that has one', () => {
    const view = renderSidebar()

    expect(view.container.querySelector('[data-slot="sidebar-menu-badge"]')).toHaveTextContent('42')
  })

  it('offers the store switch and the appearance control', async () => {
    renderSidebar()

    expect(await screen.findByRole('group', { name: 'Store' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Appearance' })).toBeInTheDocument()
  })

  it('lists the stores as rows with their glyphs under a label, as the App Store lists its devices', async () => {
    const view = renderSidebar()

    expect(await screen.findByText('Store')).toHaveAttribute('data-slot', 'sidebar-group-label')
    const row = screen.getByRole('button', { name: 'All stores' })
    expect(row).toHaveAttribute('aria-pressed', 'true')
    expect(row.querySelector('svg')).not.toBeNull()
    expect(row).toHaveClass('rounded-md', 'h-8')
    expect(view.container.querySelector('[data-slot="sidebar-store"]')).not.toBeNull()
  })

  it('draws every row’s glyph at the heavier stroke, since apps.apple.com’s are filled', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: 'Home' }).querySelector('svg')).toHaveAttribute('stroke-width', '2')
    expect(screen.getByRole('button', { name: 'All stores' }).querySelector('svg')).toHaveAttribute('stroke-width', '2')
  })

  it('sizes a section row as apps.apple.com does: 30px tall, rounded at 8, not a pill', () => {
    renderSidebar()

    // Measured on apps.apple.com at 1440: a 207 × 30 row with a 6px radius. `h-8` and `rounded-md` are the steps.
    expect(screen.getByRole('link', { name: 'Home' })).toHaveClass('rounded-md', 'h-8')
    expect(screen.getByRole('link', { name: 'Home' })).not.toHaveClass('rounded-lg')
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

  it('renders the project link only when there is one, and opens it safely', () => {
    renderSidebar({ linkHref: 'https://example.invalid', linkLabel: 'GitHub' })

    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('has no axe violations', async () => {
    const view = renderSidebar({ linkHref: 'https://example.invalid', linkLabel: 'GitHub' })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /** Milestone 4b (§19.6): the search form under the lockup and the Categories group, as `apps.apple.com` has. */
  describe('with search and categories', () => {
    const SEARCH = { label: 'Search apps', placeholder: 'Search', action: '/apps' }
    const CATEGORIES = {
      label: 'Categories',
      items: [
        { href: '/apps?category=games', label: 'Games', icon: Search01Icon, current: true },
        { href: '/apps?category=utilities', label: 'Utilities', icon: Search01Icon }
      ]
    }

    it('offers a search form that submits the query to the caller’s destination, JavaScript or not', () => {
      renderSidebar({ search: SEARCH })
      const form = screen.getByRole('search', { name: 'Search apps' })

      expect(form).toHaveAttribute('action', '/apps')
      expect(form).toHaveAttribute('method', 'get')
      const input = screen.getByRole('searchbox', { name: 'Search apps' })
      expect(input).toHaveAttribute('name', 'q')
      expect(input).toHaveAttribute('placeholder', 'Search')
    })

    it('draws the search as apps.apple.com does: a bordered white field, rounded at 8', () => {
      renderSidebar({ search: SEARCH })
      const field = screen.getByRole('searchbox', { name: 'Search apps' }).closest('[data-slot="input-group"]')

      expect(field).toHaveClass('bg-background', 'border-input', 'rounded-md', 'h-8')
    })

    it('lists the categories as links into browse, marking the current one', () => {
      renderSidebar({ categories: CATEGORIES })

      expect(screen.getByText('Categories')).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/apps?category=games')
      expect(screen.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
      expect(screen.getByRole('link', { name: 'Utilities' })).not.toHaveAttribute('aria-current')
    })

    it('renders neither when the caller gives neither', () => {
      renderSidebar()

      expect(screen.queryByRole('search')).toBeNull()
      expect(screen.queryByText('Categories')).toBeNull()
    })

    it('has no axe violations with both', async () => {
      const view = renderSidebar({ search: SEARCH, categories: CATEGORIES })
      const results = await axe(view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
    })
  })
})
