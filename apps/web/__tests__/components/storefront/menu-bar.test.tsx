import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { MenuBar } from '@/components/storefront/menu-bar'
import { render } from '../../helpers/render'

/**
 * `apps.apple.com`'s phone chrome (§20.5, Task 31): a 44px bar on the card ground under a 1px shadow, the hamburger
 * — 44 × 44, two 20 × 2 bars in the key colour — 12px in, the wordmark centred; the sidebar opens as a drawer from
 * the inline start. From `sm` the sidebar stands beside the page and the bar is not rendered.
 */
function renderBar() {
  return render(<MenuBar menuLabel='Menu' homeHref='/' name='AltShelf' drawer={<nav aria-label='Primary'>rows</nav>} />)
}

describe('menu-bar', () => {
  it("is the App Store's 44px phone bar: card ground, 1px shadow, gone from sm", () => {
    const view = renderBar()
    const bar = view.container.querySelector('[data-slot="menu-bar"]')

    expect(bar).toHaveClass('h-11', 'bg-card', 'shadow-xs', 'sm:hidden', 'sticky', 'top-0')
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

  it('has no axe violations, open and closed', async () => {
    const user = userEvent.setup()
    const view = renderBar()
    expect((await axe(view.container)).violations.map((v) => v.id)).toEqual([])

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await screen.findByRole('dialog')
    expect((await axe(document.body)).violations.map((v) => v.id)).toEqual([])
  })
})
