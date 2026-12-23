import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogTitle
} from '@altshelf/ui/components/responsive-alert-dialog'

/** Width queries only, for the reason `responsive-dialog.test.tsx` gives. */
function stubWidth(width: number) {
  vi.stubGlobal('matchMedia', (query: string) => {
    const clauses = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)]

    return {
      matches:
        clauses.length > 0 &&
        clauses.every(([, bound, value]) => (bound === 'min' ? width >= Number(value) : width <= Number(value))),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    }
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const ask = (onOpenChange = vi.fn()) => {
  render(
    <ResponsiveAlertDialog open onOpenChange={onOpenChange}>
      <ResponsiveAlertDialogContent>
        <ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogTitle>Leave without saving?</ResponsiveAlertDialogTitle>
          <ResponsiveAlertDialogDescription>What you wrote goes.</ResponsiveAlertDialogDescription>
        </ResponsiveAlertDialogHeader>
        <ResponsiveAlertDialogFooter>
          <ResponsiveAlertDialogCancel>Stay</ResponsiveAlertDialogCancel>
          <ResponsiveAlertDialogAction>Leave</ResponsiveAlertDialogAction>
        </ResponsiveAlertDialogFooter>
      </ResponsiveAlertDialogContent>
    </ResponsiveAlertDialog>
  )

  return screen.findByRole('alertdialog', { name: 'Leave without saving?' })
}

describe.each([
  ['a phone', 375, 'drawer-popup', 'drawer-overlay'],
  ['a desktop', 1024, 'alert-dialog-content', 'alert-dialog-overlay']
])('a question on %s', (_size, width, popup, overlay) => {
  it('is an alert dialog, named and described, in the shell of that size', async () => {
    stubWidth(width)
    const question = await ask()

    expect(question).toHaveAttribute('data-slot', popup)
    expect(question).toHaveAccessibleDescription('What you wrote goes.')
  })

  it('refuses a press outside, and takes Cancel for an answer', async () => {
    stubWidth(width)
    const onOpenChange = vi.fn()
    await ask(onOpenChange)

    await userEvent.click(document.querySelector(`[data-slot="${overlay}"]`)!)
    expect(onOpenChange).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Stay' }))
    await waitFor(() => expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([false]))
  })

  it("takes Escape for the keyboard's Cancel", async () => {
    stubWidth(width)
    const onOpenChange = vi.fn()
    await ask(onOpenChange)

    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([false]))
  })
})
