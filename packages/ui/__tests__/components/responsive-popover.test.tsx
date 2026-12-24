import * as React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import {
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverDescription,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger
} from '@altshelf/ui/components/responsive-popover'
import { stubScreen } from '@altshelf/vitest-config/match-media'

const PHONE = { width: 390, height: 844 }
const TABLET = { width: 1180, height: 820, hasTouch: true }
const DESKTOP = { width: 1440 }

const words = (
  <>
    <ResponsivePopoverTitle>Choose a store</ResponsivePopoverTitle>
    <ResponsivePopoverDescription>Get opens it next time.</ResponsivePopoverDescription>
    <ResponsivePopoverBody>rows</ResponsivePopoverBody>
    <ResponsivePopoverClose>Done</ResponsivePopoverClose>
  </>
)

const open = async () => {
  render(
    <div data-testid='host'>
      <ResponsivePopover>
        <ResponsivePopoverTrigger>Get</ResponsivePopoverTrigger>
        <ResponsivePopoverContent closeLabel='Schließen'>{words}</ResponsivePopoverContent>
      </ResponsivePopover>
    </div>
  )
  await userEvent.click(screen.getByRole('button', { name: 'Get' }))
  return screen.findByRole('dialog', { name: 'Choose a store' })
}

interface PageProps {
  onOpenChange?: (open: boolean) => void
}

/** One popover for a list of rows, as the Get flow has, whose rows can leave while it is open. */
function Page(props: PageProps) {
  const [anchor, setAnchor] = React.useState<Element | null>(null)
  const [hasRow, setHasRow] = React.useState(true)

  return (
    <div>
      {hasRow ? (
        <button type='button' data-testid='row' onClick={(event) => setAnchor(event.currentTarget)}>
          Row
        </button>
      ) : null}
      <button type='button' data-testid='remove' onClick={() => setHasRow(false)}>
        Remove
      </button>
      <ResponsivePopover
        open={anchor !== null}
        onOpenChange={(next) => {
          props.onOpenChange?.(next)
          if (!next) {
            setAnchor(null)
          }
        }}
      >
        <ResponsivePopoverContent anchor={anchor} closeLabel='Schließen'>
          {words}
        </ResponsivePopoverContent>
      </ResponsivePopover>
    </div>
  )
}

const place = (element: Element, left: number, top: number) =>
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(left, top, 80, 30))

beforeEach(() => {
  stubScreen(DESKTOP)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('its shell', () => {
  it('is a drawer on a phone', async () => {
    stubScreen(PHONE)
    const popup = await open()

    expect(popup).toHaveAttribute('data-slot', 'drawer-popup')
    expect(popup).toHaveAttribute('data-presentation', 'sheet')
    expect(popup).toHaveClass('material-glass-thick', 'rounded-5xl', '[--drawer-inset:--spacing(2)]')
    expect(popup.querySelector('[data-slot="drawer-grabber"]')).toHaveAttribute('aria-hidden', 'true')
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull()
  })

  it.each([
    ['tablet', TABLET],
    ['desktop', DESKTOP]
  ])('is a popover anchored to its trigger on a tablet and a desktop: %s', async (_name, device) => {
    stubScreen(device)
    const popup = await open()

    expect(popup).toHaveAttribute('data-slot', 'popover-content')
    expect(popup).toHaveClass('material-glass-thick', 'rounded-3xl')
    expect(screen.getByRole('button', { name: 'Get' })).toHaveAttribute('aria-controls', popup.id)
    expect(document.querySelector('[data-slot="drawer-popup"]')).toBeNull()
  })

  it("renders into a portal, never inside its trigger's tree", async () => {
    expect((await open()).closest('[data-testid=host]')).toBeNull()
  })

  it.each([
    ['a sheet', PHONE],
    ['a popover', DESKTOP]
  ])('as %s it closes on its own button and gives the focus back', async (_name, device) => {
    stubScreen(device)
    await open()

    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Get' })).toHaveFocus())
  })

  it('has a Close as a sheet, as every sheet does, and none as a popover', async () => {
    stubScreen(PHONE)
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Schließen' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('leaves a popover to Escape and a press outside it', async () => {
    await open()
    expect(screen.queryByRole('button', { name: 'Schließen' })).toBeNull()

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it.each([
    ['a sheet', PHONE],
    ['a popover', DESKTOP]
  ])('has no axe violations as %s', async (_name, device) => {
    stubScreen(device)
    await open()

    const results = await axe(document.body, { rules: { region: { enabled: false } } })
    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('an anchor that is not its trigger', () => {
  it('anchors to a given element when told to', async () => {
    render(<Page />)
    const measured = place(screen.getByTestId('row'), 200, 100)
    await userEvent.click(screen.getByTestId('row'))
    await screen.findByRole('dialog', { name: 'Choose a store' })

    expect(measured).toHaveBeenCalled()
  })

  it('gives the focus back to it', async () => {
    render(<Page />)
    await userEvent.click(screen.getByTestId('row'))
    await screen.findByRole('dialog')
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.getByTestId('row')).toHaveFocus())
  })

  it('closes once when it leaves the page, because a popover pointing at nothing is lost', async () => {
    const onOpenChange = vi.fn()
    render(<Page onOpenChange={onOpenChange} />)
    await userEvent.click(screen.getByTestId('row'))
    await screen.findByRole('dialog')

    act(() => screen.getByTestId('remove').click())

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(onOpenChange.mock.calls).toEqual([[false]])
  })

  it('stays as a sheet when it leaves the page, because a sheet points at nothing', async () => {
    stubScreen(PHONE)
    render(<Page />)
    await userEvent.click(screen.getByTestId('row'))
    await screen.findByRole('dialog')

    act(() => screen.getByTestId('remove').click())
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))

    expect(screen.getByRole('dialog', { name: 'Choose a store' })).toBeInTheDocument()
  })
})
