import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { SidebarPanel } from '@/components/storefront/sidebar-panel'
import { Link } from '@/i18n/navigation'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The iPad's sidebar (redesign §7.1): the desktop's, in a floating pane of thick glass that a button in the top bar
 * brings in from the start edge.
 */
function renderPanel(pathname = '/apps') {
  return render(
    <div data-slot='hub-chrome'>
      <SidebarPanel label='Sidebar' toggleLabel='Show sidebar' closeLabel='Close'>
        <form role='search' aria-label='Search apps' onSubmit={(event) => event.preventDefault()}>
          <button type='submit'>Search</button>
        </form>
        <Link href='/apps'>Apps</Link>
        <button type='button'>every store</button>
      </SidebarPanel>
    </div>,
    { pathname, device: 'tablet' }
  )
}

async function open() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Show sidebar' }))
  return { user, panel: await screen.findByRole('dialog', { name: 'Sidebar' }) }
}

beforeEach(() => {
  stubMatchMediaAtWidth(1180)
})

describe('sidebar-panel', () => {
  it('is opened by a round glass button of 48px', () => {
    renderPanel()
    const toggle = screen.getByRole('button', { name: 'Show sidebar' })

    expect(toggle).toHaveClass('size-12', 'rounded-full', 'material-bar', 'focus-visible:ring-3')
    expect(toggle).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('keeps that button where it is while the page changes', () => {
    renderPanel()

    expect(screen.getByRole('button', { name: 'Show sidebar' })).toHaveClass(
      'pushed:[view-transition-name:sidebar-toggle]',
      '[view-transition-class:bar]'
    )
  })

  it('opens the sidebar as a floating glass panel from the start edge', async () => {
    renderPanel()
    const opened = await open()

    expect(opened.panel).toHaveAttribute('data-side', 'left')
    // Thick glass, which the words on it read on: the same sidebar on a desktop has `material-bar`.
    expect(opened.panel).toHaveClass(
      'material-glass-thick',
      'rounded-3xl',
      'data-[side=left]:inset-y-3',
      'data-[side=left]:left-3',
      'data-[side=left]:w-75'
    )
    expect(opened.panel.closest('[data-slot="hub-chrome"]')).toBeNull()
  })

  it('comes from past the screen’s edge and is glass all the way, because glass that fades is a grey pane', async () => {
    renderPanel()
    const opened = await open()

    // 300px and its 12 of margin, and a little more for the shadow.
    expect(opened.panel).toHaveClass(
      'data-[side=left]:data-starting-style:-translate-x-85',
      'data-[side=left]:data-ending-style:-translate-x-85',
      'motion-reduce:transition-none'
    )
    expect(opened.panel.className).not.toMatch(/opacity/)
  })

  it('has a Close, for a reader with no Escape, no swipe and no backdrop to press', async () => {
    renderPanel()
    const opened = await open()
    const close = screen.getByRole('button', { name: 'Close' })

    expect(close).toHaveClass('size-8', 'after:-inset-1.5')
    await opened.user.click(close)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('closes on Escape, and gives the focus back to its button', async () => {
    renderPanel()
    const opened = await open()

    await opened.user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByRole('button', { name: 'Show sidebar' })).toHaveFocus()
  })

  it('closes on navigation', async () => {
    const view = renderPanel('/')
    const opened = await open()

    await opened.user.click(screen.getByRole('link', { name: 'Apps' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    view.unmount()
  })

  it('closes on a link to the page the reader is on, which navigates nowhere', async () => {
    renderPanel('/apps')
    const opened = await open()

    await opened.user.click(screen.getByRole('link', { name: 'Apps' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('leaves a search the browser is sending alone, because taking the form away would cancel it', async () => {
    render(
      <SidebarPanel label='Sidebar' toggleLabel='Show sidebar' closeLabel='Close'>
        <form role='search' aria-label='Search apps' action='/apps' />
      </SidebarPanel>
    )
    await open()

    fireEvent.submit(screen.getByRole('search', { name: 'Search apps' }))

    expect(screen.getByRole('dialog', { name: 'Sidebar' })).not.toHaveAttribute('data-ending-style')
    expect(screen.getByRole('dialog', { name: 'Sidebar' })).toHaveAttribute('data-open')
  })

  it('closes on a search, whose results are under it', async () => {
    renderPanel()
    const opened = await open()

    await opened.user.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('stays open for a control that goes nowhere', async () => {
    renderPanel()
    const opened = await open()

    await opened.user.click(screen.getByRole('button', { name: 'every store' }))

    expect(screen.getByRole('dialog', { name: 'Sidebar' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    renderPanel()
    await open()
    const results = await axe(document.body)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
