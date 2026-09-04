import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { HubChrome } from '@/modules/hub/chrome'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

describe('the hub chrome', () => {
  it('names the four destinations §7.1 fixes', () => {
    render(<HubChrome section='home'>x</HubChrome>)

    for (const label of ['Home', 'Apps', 'Sources', 'News']) {
      expect(screen.getAllByRole('link', { name: label }).length).toBeGreaterThan(0)
    }
  })

  it('offers settings as a sheet rather than a page, because there is no settings page', () => {
    render(<HubChrome section='home'>x</HubChrome>)

    // A link would promise a route that does not exist. `aria-haspopup` is what tells a reader which it is.
    expect(screen.getAllByRole('button', { name: 'Settings' })[0]).toHaveAttribute('aria-haspopup', 'dialog')
  })

  it('marks the current section for a screen reader', () => {
    render(<HubChrome section='sources'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(within(sidebar).getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
  })

  it('marks nothing current on a section it is not on', () => {
    render(<HubChrome section='home'>x</HubChrome>)
    const sidebar = screen.getByRole('navigation', { name: 'Sections' })

    expect(within(sidebar).getByRole('link', { name: 'News' })).not.toHaveAttribute('aria-current')
  })

  it('puts the page inside the main landmark the skip link points at', () => {
    render(<HubChrome section='home'>the page</HubChrome>)

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(within(screen.getByRole('main')).getByText('the page')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(<HubChrome section='home'>x</HubChrome>)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
