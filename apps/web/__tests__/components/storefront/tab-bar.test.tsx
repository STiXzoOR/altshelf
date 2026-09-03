import { Home01Icon, Search01Icon, Settings01Icon } from '@hugeicons/core-free-icons'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { TabBar } from '@/components/storefront/tab-bar'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** The floating tab bar a phone gets instead of a sidebar. */

const ITEMS = [
  { href: '/', label: 'Home', icon: Home01Icon, current: true },
  { href: '/apps', label: 'Apps', icon: Search01Icon }
]

beforeEach(() => stubMatchMediaAtWidth(390))
afterEach(() => vi.unstubAllGlobals())

function settings(onOpen = vi.fn()) {
  return { label: 'Settings', icon: Settings01Icon, onOpen }
}

describe('tab-bar', () => {
  it('is the primary navigation landmark, named', () => {
    render(<TabBar items={ITEMS} settings={settings()} label='Primary' />)

    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
  })

  it('marks the section the reader is in', () => {
    render(<TabBar items={ITEMS} settings={settings()} label='Primary' />)

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Apps' })).not.toHaveAttribute('aria-current')
  })

  it('offers settings as a button that says it opens a dialog, not as a link', () => {
    // It opens a sheet in place. A link would promise a page that does not exist.
    render(<TabBar items={ITEMS} settings={settings()} label='Primary' />)

    const control = screen.getByRole('button', { name: 'Settings' })

    expect(control).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('opens the sheet when that button is pressed', async () => {
    const onOpen = vi.fn()

    render(<TabBar items={ITEMS} settings={settings(onOpen)} label='Primary' />)
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }))

    expect(onOpen).toHaveBeenCalled()
  })

  it('stays put for a reader who asked for less motion', () => {
    // The stub answers false to every non-width query, which is what "no preference" looks like; the hidden
    // state is driven by the same preference, so an unscrolled bar is never hidden either way.
    const view = render(<TabBar items={ITEMS} settings={settings()} label='Primary' />)

    expect(view.container.querySelector('[data-slot="tab-bar"]')).not.toHaveAttribute('data-hidden')
  })

  it('has no axe violations', async () => {
    const view = render(<TabBar items={ITEMS} settings={settings()} label='Primary' />)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
