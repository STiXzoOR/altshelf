import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast, ToastProvider } from '@altshelf/ui/components/toast'
import { ActionSheet } from '@/components/storefront/action-sheet'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** The iOS action sheet: a grouped list of things to do, and a Close in its corner. */

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => {
  act(() => toast.dismiss())
  vi.unstubAllGlobals()
})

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
      closeLabel='Close'
      copiedLabel='Copied'
      {...props}
    />
  )
}

describe('action-sheet', () => {
  it('rises from the foot on a phone, floating at 38px corners', () => {
    stubMatchMediaAtWidth(390)
    const view = renderSheet()
    const popup = view.container.ownerDocument.querySelector('[data-slot="drawer-popup"]')

    expect(popup).not.toBeNull()
    expect(popup).toHaveClass('rounded-5xl')
  })

  it('scrolls its rows on a phone, with 16px around them', async () => {
    // Bare in the sheet, its last row stood on the screen's edge, and rows past the height limit were out of reach.
    stubMatchMediaAtWidth(390)
    renderSheet()
    const body = (await screen.findByRole('button', { name: 'Copy source URL' })).closest(
      '[data-slot="responsive-dialog-body"]'
    )

    expect(body).toHaveClass('overflow-y-auto', 'p-4')
    expect(body).toContainElement(screen.getByRole('link', { name: 'Install with AltStore PAL' }))
  })

  it('leaves its rows the room for their focus ring in the dialog, whose body scrolls and would clip it', () => {
    renderSheet()
    const body = screen.getByRole('button', { name: 'Copy source URL' }).closest('[data-slot="responsive-dialog-body"]')

    expect(body).toHaveClass('sm:-mx-2.5', 'sm:px-2.5', 'sm:-my-1', 'sm:py-1')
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
    render(<ToastProvider label='Notifications' closeLabel='Dismiss' />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy source URL' }))

    expect(writeText).toHaveBeenCalledWith(ACTIONS[2]!.copyValue)
    await waitFor(() => expect(document.querySelector('[data-slot="toast"]')).toHaveTextContent('Copied'))
    expect(screen.getByRole('button', { name: /^Copy source URL$/ })).toBeInTheDocument()
  })

  it('carries no store attribute: a caller offers the actions the reader’s store can use (ADR 0043)', () => {
    const view = renderSheet()

    expect(view.container.ownerDocument.querySelector('[data-slot="action-sheet-action"]')).not.toHaveAttribute(
      'data-stores'
    )
  })

  it('offers one way out, a Close apart from the actions', () => {
    renderSheet()

    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  })

  it('closes through the sheet rather than keeping a second idea of open', async () => {
    const onOpenChange = vi.fn()

    renderSheet({ onOpenChange })
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    // UI SDK hands the reason along with the state, so only the first argument is the contract here.
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })

  it('renders what the page put in its aside only where there is room for it', () => {
    // The QR tile is the page's, not the sheet's: encoding a deep link is not a sheet's job.
    renderSheet({ aside: <div data-testid='qr'>QR</div> })

    expect(screen.getByTestId('qr')).toBeInTheDocument()
  })
})
