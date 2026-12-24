import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogTitle
} from '@altshelf/ui/components/responsive-dialog'
import { ResponsivePopover, ResponsivePopoverTrigger } from '@altshelf/ui/components/responsive-popover'
import { ResponsivePopoverContent, ResponsivePopoverTitle } from '@altshelf/ui/components/responsive-popover-content'
import { toast, ToastProvider } from '@altshelf/ui/components/toast'
import { stubScreen } from '@altshelf/vitest-config/match-media'

const show = (...args: Parameters<typeof toast>) => {
  render(
    <div data-testid='host'>
      <ToastProvider label='Mitteilungen' closeLabel='Schließen' />
    </div>
  )
  let id = ''
  act(() => {
    id = toast(...args)
  })
  return id
}

const surface = () => document.querySelector<HTMLElement>('[data-slot="toast"]')!

afterEach(() => {
  act(() => toast.dismiss())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('toast', () => {
  /**
   * The region is an open popover for as long as the page is, and while one is open iOS Safari paints a flat strip
   * behind the clock and behind its address bar, where the page should run on. No other browser shows it.
   */
  it('is not displayed until there is a toast, and what is announced has its place before that', () => {
    render(<ToastProvider label='Mitteilungen' closeLabel='Schließen' />)

    const region = document.querySelector('[data-slot="toast-region"]')!
    expect(region).toHaveClass('not-has-data-[slot=toast]:hidden')
    expect(surface()).toBeNull()
    const live = document.querySelector('[aria-live="polite"]')
    expect(live).toBeInTheDocument()
    expect(region).not.toContainElement(live as HTMLElement)
  })

  it('shows its words in a region named in the reader’s language, outside the tree it is mounted in', async () => {
    show('Link kopiert', { description: 'altshelf.app' })

    const region = await screen.findByRole('region', { name: 'Mitteilungen' })
    expect(within(region).getByText('Link kopiert')).toBeInTheDocument()
    expect(within(region).getByText('altshelf.app')).toBeInTheDocument()
    expect(screen.getByTestId('host')).not.toContainElement(region)
  })

  it('is a capsule of thick glass that slides, while what is in it fades', async () => {
    show('Link kopiert')
    await screen.findByText('Link kopiert')

    expect(surface()).toHaveClass('material-glass-thick', 'rounded-3xl')
    expect(surface().className).not.toMatch(/opacity|fade|animate-/)
    const content = surface().querySelector('[data-slot="toast-content"]')
    expect(content).toHaveClass('transition-opacity', 'in-data-starting-style:opacity-0')
    expect(content).toContainElement(screen.getByText('Link kopiert'))
  })

  it('goes by itself, and has no Close to press for it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    show('Link kopiert', { duration: 1000 })
    await screen.findByText('Link kopiert')
    expect(screen.queryByRole('button', { name: 'Schließen' })).toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    // What was announced stays in UI SDK's live region, so it is the toast that is looked for.
    await waitFor(() => expect(surface()).toBeNull())
  })

  it('stays as long as it is told to, with a link to act on and a Close of 44px to a finger', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    show('Opening SideStore…', {
      duration: Infinity,
      action: { label: 'Didn’t open? Get SideStore', href: 'https://sidestore.io' }
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })

    expect(await screen.findByRole('link', { name: 'Didn’t open? Get SideStore' })).toHaveAttribute(
      'href',
      'https://sidestore.io'
    )
    const close = screen.getByRole('button', { name: 'Schließen' })
    expect(close).toHaveClass('size-8', 'after:absolute', 'after:-inset-1.5')
    await user.click(close)
    await waitFor(() => expect(screen.queryByText('Opening SideStore…')).toBeNull())
  })

  it('is closed by its id, which is how a page that has been left takes it back', async () => {
    const id = show('Opening SideStore…', { duration: Infinity })
    await screen.findByText('Opening SideStore…')

    act(() => toast.dismiss(id))

    await waitFor(() => expect(screen.queryByText('Opening SideStore…')).toBeNull())
  })

  it('has no axe violations', async () => {
    show('Opening SideStore…', { duration: Infinity, action: { label: 'Get SideStore', href: 'https://sidestore.io' } })
    await screen.findByText('Opening SideStore…')

    const results = await axe(document.body, { rules: { region: { enabled: false } } })
    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** A toast stands over a sheet, so a press on it lands outside the sheet, which closes on such a press. */
describe('over an open sheet', () => {
  const PHONE = { width: 390, height: 844, hasTouch: true }
  const provider = <ToastProvider label='Mitteilungen' closeLabel='Schließen' />

  async function pressBoth(press: (element: Element) => Promise<void>) {
    const onAction = vi.fn()
    act(() => {
      toast('Opening SideStore…', {
        duration: Infinity,
        action: { label: 'Try again', onAction, dismiss: false }
      })
    })
    await press(await screen.findByRole('button', { name: 'Try again' }))
    expect(onAction).toHaveBeenCalledOnce()
    await press(within(surface()).getByRole('button', { name: 'Schließen' }))
    await waitFor(() => expect(surface()).toBeNull())
  }

  it('leaves a dialog’s sheet open, by mouse', async () => {
    stubScreen({ ...PHONE, hasTouch: false })
    render(
      <>
        <ResponsiveDialog open onOpenChange={() => expect.unreachable('the sheet was closed')}>
          <ResponsiveDialogContent closeLabel='Schließen'>
            <ResponsiveDialogTitle>Get Delta</ResponsiveDialogTitle>
          </ResponsiveDialogContent>
        </ResponsiveDialog>
        {provider}
      </>
    )
    await screen.findByRole('dialog', { name: 'Get Delta' })

    await pressBoth((element) => userEvent.click(element))

    expect(screen.getByRole('dialog', { name: 'Get Delta' })).toHaveAttribute('data-open')
  })

  it('leaves a popover’s sheet open, by touch', async () => {
    stubScreen(PHONE)
    render(
      <>
        <ResponsivePopover>
          <ResponsivePopoverTrigger>Get</ResponsivePopoverTrigger>
          <ResponsivePopoverContent closeLabel='Schließen'>
            <ResponsivePopoverTitle>Get Delta</ResponsivePopoverTitle>
          </ResponsivePopoverContent>
        </ResponsivePopover>
        {provider}
      </>
    )
    const user = userEvent.setup()
    const tap = (element: Element) => user.pointer([{ keys: '[TouchA]', target: element }])
    await tap(screen.getByRole('button', { name: 'Get' }))
    await screen.findByRole('dialog', { name: 'Get Delta' })

    await pressBoth(tap)

    expect(screen.getByRole('dialog', { name: 'Get Delta' })).toHaveAttribute('data-open')
  })
})
