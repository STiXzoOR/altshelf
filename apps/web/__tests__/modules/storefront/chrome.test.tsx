import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The chrome around one source's pages, inside the hub. The hub stays the hub: a developer page on the App Store
 * never replaces the App Store's own sidebar, and a reader who opened a source from the directory has to be able
 * to see where they are and get back.
 */
function renderChrome(section: 'home' | 'apps' | 'news' = 'home', backHref?: string) {
  return render(
    <StorefrontChrome
      slug='stix'
      sourceName='STiX Apps'
      appCount={3}
      section={section}
      navTitle='STiX Apps'
      hero={<h1>STiX Apps</h1>}
      {...(backHref === undefined ? {} : { backHref })}
    >
      the page
    </StorefrontChrome>
  )
}

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

describe('the storefront chrome, inside the hub', () => {
  it('keeps the hub’s lockup and its four sections in the sidebar, with Sources current', () => {
    renderChrome()
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(screen.getByRole('link', { name: 'AltShelf' })).toHaveAttribute('href', '/')
    expect(within(sidebar).getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
    expect(within(sidebar).getByRole('link', { name: 'Today' })).toHaveAttribute('href', '/')
    expect(within(sidebar).getByRole('link', { name: 'Apps' })).toHaveAttribute('href', '/apps')
  })

  it('lists the source’s own sections as a group named for it, marking the one the reader is in', () => {
    const view = renderChrome('apps')
    const group = view.container.querySelector('[data-slot="sidebar-sections"]') as HTMLElement

    expect(group).toHaveTextContent('STiX Apps')
    expect(within(group).getByRole('link', { name: 'Apps' })).toHaveAttribute('href', '/sources/stix/apps')
    expect(within(group).getByRole('link', { name: 'Apps' })).toHaveAttribute('aria-current', 'page')
    expect(within(group).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/sources/stix')
    expect(within(group).getByRole('link', { name: 'News' })).toHaveAttribute('href', '/sources/stix/news')
    expect(group).toHaveTextContent('3 apps')
  })

  it('gives the tab bar the hub’s destinations, with Sources current', () => {
    renderChrome()
    const tabs = screen.getByRole('navigation', { name: 'Primary' })

    expect(within(tabs).getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
    expect(within(tabs).getByRole('link', { name: 'Today' })).toHaveAttribute('href', '/')
  })

  it('offers a way back to the directory from the source’s front, as a pushed page has on iOS', () => {
    renderChrome()

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/sources')
  })

  it('goes back where the page says on the source’s inner pages', () => {
    renderChrome('apps', '/sources/stix')

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/sources/stix')
  })

  it('searches this source’s apps from the sidebar', () => {
    renderChrome()

    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveAttribute('action', '/sources/stix/apps')
  })

  it('has no axe violations', async () => {
    const view = renderChrome()
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
