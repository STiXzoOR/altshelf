import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger
} from '@altshelf/ui/components/dialog'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger
} from '@altshelf/ui/components/sheet'

/**
 * What every overlay promises whichever primitive is underneath. Written against Base UI before the move to UI SDK
 * (ADR 0049), so a failure here is a behaviour that changed. That the page behind does not scroll, and that a sheet
 * follows a finger, need a browser: `apps/web/__e2e-tests__/sheets.spec.ts` has those.
 */

interface OverlayProps {
  onOpenChange?: (open: boolean) => void
}

const overlays = {
  dialog: {
    popup: 'dialog-content',
    overlay: 'dialog-overlay',
    Example: (props: OverlayProps) => (
      <Dialog {...props}>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Version history</DialogTitle>
          <DialogDescription>Every build.</DialogDescription>
          <DialogClose>Done</DialogClose>
        </DialogContent>
      </Dialog>
    )
  },
  sheet: {
    popup: 'sheet-content',
    overlay: 'sheet-overlay',
    Example: (props: OverlayProps) => (
      <Sheet {...props}>
        <SheetTrigger>Open</SheetTrigger>
        <SheetContent>
          <SheetTitle>Version history</SheetTitle>
          <SheetDescription>Every build.</SheetDescription>
          <SheetClose>Done</SheetClose>
        </SheetContent>
      </Sheet>
    )
  }
}

const slot = (name: string) => document.querySelector(`[data-slot="${name}"]`)

describe.each(Object.entries(overlays))('%s', (_name, overlay) => {
  const open = async (props: OverlayProps = {}) => {
    render(
      <div data-testid='host'>
        <overlay.Example {...props} />
      </div>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    return screen.findByRole('dialog', { name: 'Version history' })
  }

  it('is a dialog named and described by its own words', async () => {
    const popup = await open()

    expect(popup).toHaveAttribute('data-slot', overlay.popup)
    expect(popup).toHaveAccessibleDescription('Every build.')
    expect(slot(overlay.overlay)).toBeInTheDocument()
  })

  it('is never inside the tree of what opened it', async () => {
    const popup = await open()

    expect(screen.getByTestId('host')).not.toContainElement(popup)
  })

  it('gives the focus to its first button, and back to what opened it on Escape', async () => {
    const popup = await open()

    await waitFor(() => expect(within(popup).getByRole('button', { name: 'Done' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus())
  })

  it('closes on a press outside it', async () => {
    const onOpenChange = vi.fn()
    await open({ onOpenChange })
    onOpenChange.mockClear()

    await userEvent.click(slot(overlay.overlay)!)

    await waitFor(() => expect(onOpenChange.mock.calls.map(([next]) => next)).toEqual([false]))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('closes on its own button', async () => {
    const popup = await open()

    await userEvent.click(within(popup).getByRole('button', { name: 'Done' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
