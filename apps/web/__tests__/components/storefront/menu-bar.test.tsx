import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { MenuBar } from '@/components/storefront/menu-bar'
import { render } from '../../helpers/render'

/**
 * `apps.apple.com`'s phone chrome (§20.5, Task 31): a 44px bar of glass, the hamburger
 * — 44 × 44, two 20 × 2 bars in the key colour — 12px in, the wordmark centred; the sidebar opens as a drawer from
 * the inline start. From `sm` the sidebar stands beside the page and the bar is not rendered.
 */
function renderBar() {
  return render(<MenuBar menuLabel='Menu' homeHref='/' name='AltShelf' drawer={<nav aria-label='Primary'>rows</nav>} />)
}

describe('menu-bar', () => {
  it('is a 44px phone bar of glass, stuck to the top, gone from sm', () => {
    const view = renderBar()
    const bar = view.container.querySelector('[data-slot="menu-bar"]')

    // Glass brings its own fill and shadow (redesign §4.2), so the bar's ground and its 1px shadow are not beside it.
    expect(bar).toHaveClass('h-11', 'material-glass', 'sm:hidden', 'sticky', 'top-0')
    // One at a time: given several, `not.toHaveClass` passes as long as a single one is missing.
    for (const gone of ['bg-card', 'bg-bar/80', 'shadow-xs']) {
      expect(bar, gone).not.toHaveClass(gone)
    }
  })

  it('puts the hamburger 12px in at 44 × 44 with two bars in the key colour, and the wordmark home link centred', () => {
    const view = renderBar()
    const button = screen.getByRole('button', { name: 'Menu' })

    expect(button).toHaveClass('size-11')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(view.container.querySelectorAll('[data-slot="menu-bar-bread"]')).toHaveLength(2)
    expect(view.container.querySelector('[data-slot="menu-bar-bread"]')).toHaveClass('h-0.5', 'w-5', 'bg-primary')
    expect(screen.getByRole('link', { name: 'AltShelf' })).toHaveAttribute('href', '/')
  })

  it('opens the drawer with the sidebar in it, and closes it on Escape', async () => {
    const user = userEvent.setup()
    const view = renderBar()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog.querySelector('nav[aria-label="Primary"]')).not.toBeNull()
    // The dialog makes the rest of the page inert while it is open, so the button is read from the container.
    expect(view.container.querySelector('[data-slot="menu-bar-menu"]')).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false')
  })

  it("opens the drawer as the App Store's: the whole navigation under the bar, full width, and the hamburger becomes the X", async () => {
    const user = userEvent.setup()
    const view = renderBar()
    const breads = () => [...view.container.querySelectorAll('[data-slot="menu-bar-bread"]')]

    for (const bread of breads()) {
      expect(bread).not.toHaveClass('rotate-45', '-rotate-45')
    }

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    const dialog = await screen.findByRole('dialog')

    // Under the bar, to the viewport's foot, the width of the screen, on the bar's own ground, with no scrim over
    // the bar: apps.apple.com's `nav.is-expanded`, measured on 2026-09-07.
    expect(dialog).toHaveClass('data-[side=top]:top-11', 'bottom-0', 'w-full', 'max-w-none', 'bg-bar', 'border-0')
    expect(dialog).not.toHaveClass('w-65')
    // No scrim and no blur over the bar, which the drawer leaves uncovered and whose X must stay readable.
    const overlay = view.container.ownerDocument.querySelector('[data-slot="sheet-overlay"]')
    expect(overlay).toHaveClass('bg-transparent', 'supports-backdrop-filter:backdrop-blur-none')
    expect(breads()[0]).toHaveClass('translate-y-1', 'rotate-45')
    expect(breads()[1]).toHaveClass('-translate-y-1', '-rotate-45')
  })

  it('has no axe violations, open and closed', async () => {
    const user = userEvent.setup()
    const view = renderBar()
    expect((await axe(view.container)).violations.map((v) => v.id)).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await screen.findByRole('dialog')
    expect((await axe(document.body)).violations.map((v) => v.id)).toEqual([])
  })
})
