import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { StorePill } from '@/modules/shell/store-pill'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** One pill, one sheet (the plan's amendment 39): the stores, the appearance, and the way to the rest of the settings. */
async function openPill() {
  const user = userEvent.setup()
  render(<StorePill />, { device: 'phone' })
  await user.click(screen.getByRole('button', { name: 'Store: Every store' }))
  return { user, sheet: await screen.findByRole('dialog', { name: 'Get opens' }) }
}

beforeEach(() => {
  document.cookie = 'altshelf-store=; path=/; max-age=0'
  stubMatchMediaAtWidth(390)
})
afterEach(() => vi.unstubAllGlobals())

describe('store-pill', () => {
  it('opens the stores, then the appearance, then the settings, then the way to the guide', async () => {
    const opened = await openPill()
    const sheet = within(opened.sheet)
    const order = [
      sheet.getByRole('radiogroup', { name: 'Get opens' }),
      sheet.getByRole('group', { name: 'Appearance' }),
      sheet.getByRole('button', { name: 'Settings' }),
      sheet.getByRole('link', { name: 'How installing works' })
    ]

    expect(sheet.getAllByRole('radio')).toHaveLength(6)
    // The rows have the stores' full names, and the pill the short ones.
    expect(sheet.getByRole('radio', { name: 'AltStore PAL' })).toBeInTheDocument()
    expect(sheet.getByRole('radio', { name: 'AltStore Classic' })).toBeInTheDocument()
    expect(
      order.toSorted((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    ).toEqual(order)
  })

  it('opens the whole of the settings over itself, and is there again when they close', async () => {
    const opened = await openPill()

    await opened.user.click(within(opened.sheet).getByRole('button', { name: 'Settings' }))
    const settings = await screen.findByRole('dialog', { name: 'Settings' })
    expect(within(settings).getByRole('heading', { name: 'Language' })).toBeInTheDocument()
    // Opened from Settings the picker is the stores alone (amendment 39), so only the pill's has the line.
    expect(within(settings).queryByRole('link', { name: 'How installing works' })).toBeNull()
    await opened.user.keyboard('{Escape}')

    expect(await screen.findByRole('dialog', { name: 'Get opens' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    await openPill()
    const results = await axe(document.body)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
