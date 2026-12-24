import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { StorefrontChrome } from '@/modules/storefront/chrome'
import type { DeviceClass } from '../../helpers/device-class'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The chrome around one source's pages, inside the hub. The hub stays the hub: a developer page on the App Store
 * never replaces the App Store's own sidebar, and a reader who opened a source from the directory has to be able
 * to see where they are and get back.
 */
function renderChrome(section: 'home' | 'apps' | 'news' = 'home', device: DeviceClass = 'desktop') {
  return render(
    <StorefrontChrome slug='stix' sourceName='STiX Apps' appCount={3} section={section} hero={<h1>STiX Apps</h1>}>
      the page
    </StorefrontChrome>,
    { device }
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

describe('the storefront chrome, inside the hub', () => {
  it('keeps the hub’s lockup and its four sections in the sidebar, with Sources current', () => {
    renderChrome()
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(screen.getAllByRole('link', { name: 'AltShelf' })[0]).toHaveAttribute('href', '/')
    expect(within(sidebar).getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
    expect(within(sidebar).getByRole('link', { name: 'Today' })).toHaveAttribute('href', '/')
    expect(within(sidebar).getByRole('link', { name: 'Apps' })).toHaveAttribute('href', '/apps')
  })

  it('suggests nothing from the whole catalogue in the field that searches this source', async () => {
    renderChrome()
    const form = screen.getByRole('search', { name: 'Search apps' })
    await userEvent.click(within(form).getByRole('searchbox'))
    await vi.dynamicImportSettled()

    expect(within(form).queryByRole('combobox')).toBeNull()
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

  it('renders the phone tab bar, the tablet tab bar and the sidebar, each under its own device class', () => {
    const view = renderChrome()

    expect(view.container.querySelector('[data-placement="bottom"]')).toHaveClass('hidden', 'phone:flex')
    expect(view.container.querySelector('[data-placement="top"]')).toHaveClass('hidden', 'tablet:flex')
    expect(view.container.querySelector('[data-slot="storefront-sidebar"]')).toHaveClass('hidden', 'desktop:flex')
  })

  it('lights Sources in the tab bar, and Search is the hub’s', () => {
    renderChrome('apps', 'phone')
    const tabs = screen.getByRole('navigation', { name: 'Tabs' })

    expect(within(tabs).getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
    expect(within(tabs).getByRole('link', { name: 'Apps' })).not.toHaveAttribute('aria-current')
    expect(within(tabs).getByRole('link', { name: 'Search' })).toHaveAttribute('href', '/search')
  })

  it('has the source’s own pages in the tablet’s panel', async () => {
    const user = userEvent.setup()
    renderChrome('apps', 'tablet')

    await user.click(screen.getByRole('button', { name: 'Show sidebar' }))
    const panel = await screen.findByRole('dialog', { name: 'Sidebar' })
    const group = panel.querySelector<HTMLElement>('[data-slot="sidebar-sections"]') as HTMLElement

    expect(within(group).getByRole('link', { name: 'News' })).toHaveAttribute('href', '/sources/stix/news')
  })

  it('leads to the guide from the sidebar’s foot', () => {
    renderChrome()

    expect(screen.getByRole('link', { name: 'How installing works' })).toHaveAttribute('href', '/guide')
  })

  it('has no menu bar', () => {
    const view = renderChrome()

    expect(view.container.querySelector('[data-slot="menu-bar"]')).toBeNull()
  })

  it('makes the chrome root the one isolated group, and main a plain block below the status bar', () => {
    const view = renderChrome()
    const main = screen.getByRole('main')

    expect(view.container.querySelector('[data-slot="storefront-chrome"]')).toHaveClass('relative', 'isolate')
    expect(main).not.toHaveClass('relative')
    expect(main.className).not.toMatch(/\bisolate\b|(^|\s|:)-?z-/)
    expect(main).toHaveClass('phone:pt-[env(safe-area-inset-top)]', 'phone:pb-[calc(min(var(--spacing),4px)*28)]')
    expect(main).toHaveClass('tablet:pt-[calc(max(var(--spacing)*5,env(safe-area-inset-top))+var(--spacing)*18)]')
  })

  it('searches this source’s apps from the sidebar', () => {
    renderChrome()

    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveAttribute('action', '/sources/stix/apps')
  })

  it('offers the five stores and every store in the lockup’s menu', async () => {
    const user = userEvent.setup()
    renderChrome()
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

  it('has no axe violations', async () => {
    const view = renderChrome()
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  it('says between the header and the page that there is no network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    renderChrome()

    expect(within(screen.getByRole('main')).getByRole('status')).toHaveTextContent(
      'You’re offline. Showing what you saw last.'
    )
  })
})
