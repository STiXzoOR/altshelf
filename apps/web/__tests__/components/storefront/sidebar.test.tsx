import { Home01Icon, News01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import { screen } from '@testing-library/react'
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
    { value: 'all', label: 'All stores' },
    { value: 'pal', label: 'AltStore PAL' }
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
