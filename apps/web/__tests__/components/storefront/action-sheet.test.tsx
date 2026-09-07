import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActionSheet } from '@/components/storefront/action-sheet'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** The iOS action sheet: a grouped list of things to do, and Cancel on its own. */

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

const ACTIONS = [
  { id: 'pal', label: 'Install with AltStore PAL', href: 'altstore://install?url=x' },
  { id: 'classic', label: 'Install with AltStore Classic', href: 'altstore://source?url=y' },
  { id: 'copy', label: 'Copy source URL', copyValue: 'https://example.invalid/source.json' }
]

function renderSheet(props: Record<string, unknown> = {}) {
  return render(
    <ActionSheet
      open
      onOpenChange={vi.fn()}
      title='Get Delta'
      actions={ACTIONS}
      cancelLabel='Cancel'
      copiedLabel='Copied'
      {...props}
    />
  )
}

describe('action-sheet', () => {
  it("rises from the foot on a phone with corners at 24, the App Store's largest radius, not the theme's pill", () => {
    // The drawer's popup carried `rounded-4xl`, which the theme makes the pill's infinity: on a phone the sheet's
    // corners were half its height (2026-09-07).
    stubMatchMediaAtWidth(390)
    const view = renderSheet()
    const popup = view.container.ownerDocument.querySelector('[data-slot="drawer-popup"]')

    expect(popup).not.toBeNull()
    expect(popup).toHaveClass('rounded-2xl')
    expect(popup).not.toHaveClass('rounded-4xl')
  })

  it('renders an action with a destination as a link and one without as a button', () => {
    renderSheet()

    expect(screen.getByRole('link', { name: 'Install with AltStore PAL' })).toHaveAttribute('href', ACTIONS[0]!.href)
    expect(screen.getByRole('button', { name: 'Copy source URL' })).toBeInTheDocument()
  })

  it('copies without navigating, and says so in the words it was given', async () => {
    const writeText = vi.fn(async () => undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })

    renderSheet()
    await userEvent.click(screen.getByRole('button', { name: 'Copy source URL' }))

    expect(writeText).toHaveBeenCalledWith(ACTIONS[2]!.copyValue)
    expect(await screen.findByText('Copied')).toBeInTheDocument()
  })

  it('carries no store attribute: a caller offers the actions the reader’s store can use (ADR 0043)', () => {
    const view = renderSheet()

    expect(view.container.ownerDocument.querySelector('[data-slot="action-sheet-action"]')).not.toHaveAttribute(
      'data-stores'
    )
  })

  it('offers Cancel as its own row, apart from the actions', () => {
    renderSheet()

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  })

  it('closes through the sheet rather than keeping a second idea of open', async () => {
    const onOpenChange = vi.fn()

    renderSheet({ onOpenChange })
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    // Base UI hands the reason along with the state, so only the first argument is the contract here.
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })

  it('renders what the page put in its aside only where there is room for it', () => {
    // The QR tile is the page's, not the sheet's: encoding a deep link is not a sheet's job.
    renderSheet({ aside: <div data-testid='qr'>QR</div> })

    expect(screen.getByTestId('qr')).toBeInTheDocument()
  })
})
