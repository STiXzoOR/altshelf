import * as React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import {
  createPopoverController,
  ResponsivePopover,
  ResponsivePopoverTrigger
} from '@altshelf/ui/components/responsive-popover'
import {
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverDescription,
  ResponsivePopoverTitle
} from '@altshelf/ui/components/responsive-popover-content'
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
  /** Opens it from code as the page mounts, for the first row. */
  isOpenedAtOnce?: boolean
  /** The rows are inside the popover, and need no controller. */
  isInside?: boolean
}

/** One popover for a list of rows, as the Get flow has, whose rows can leave while it is open. */
function Page(props: PageProps) {
  const [controller] = React.useState(() => createPopoverController<string>())
  const [rows, setRows] = React.useState(['Alpha', 'Beta', 'Gamma'])
  const isOpenedAtOnce = props.isOpenedAtOnce === true

  React.useEffect(() => {
    if (isOpenedAtOnce) {
      void controller.open({ payload: 'Alpha' })
    }
  }, [controller, isOpenedAtOnce])

  const isInside = props.isInside === true
  const list = rows.map((row) => (
    <ResponsivePopoverTrigger key={row} {...(isInside ? {} : { controller })} payload={row}>
      {row}
    </ResponsivePopoverTrigger>
  ))

  return (
    <div>
      {isInside ? null : list}
      <button type='button' data-testid='remove' onClick={() => setRows(rows.filter((row) => row !== 'Beta'))}>
        Remove
      </button>
      <ResponsivePopover
        controller={controller}
        {...(props.onOpenChange === undefined ? {} : { onOpenChange: props.onOpenChange })}
      >
        {isInside ? list : null}
        <ResponsivePopoverContent<string> closeLabel='Schließen'>
          {({ payload }) => (
            <>
              <ResponsivePopoverTitle>Get {payload}</ResponsivePopoverTitle>
              <ResponsivePopoverClose>Done</ResponsivePopoverClose>
            </>
          )}
        </ResponsivePopoverContent>
      </ResponsivePopover>
    </div>
  )
}

const rowButton = (name: string) => screen.getByRole('button', { name, hidden: true })
const later = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)))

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

  it('is the same shell inside and out where a phone taps before React has the whole page', async () => {
    stubScreen({ ...PHONE, hasTouch: true })
    render(
      <ResponsivePopover isAsServed>
        <ResponsivePopoverTrigger>Get</ResponsivePopoverTrigger>
        <ResponsivePopoverContent closeLabel='Schließen'>{words}</ResponsivePopoverContent>
      </ResponsivePopover>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Get' }))
    const popup = await screen.findByRole('dialog', { name: 'Choose a store' })

    expect(popup).toHaveAttribute('data-presentation', 'sheet')
    expect(popup).toHaveAttribute('data-slot', 'drawer-popup')
  })

  it('is as wide as a phone as a sheet, whatever width the popover is given', async () => {
    stubScreen(PHONE)
    render(
      <ResponsivePopover>
        <ResponsivePopoverTrigger>Get</ResponsivePopoverTrigger>
        <ResponsivePopoverContent closeLabel='Schließen' className='w-80 max-w-md'>
          {words}
        </ResponsivePopoverContent>
      </ResponsivePopover>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Get' }))

    expect(await screen.findByRole('dialog')).toHaveClass('phone:w-auto', 'data-[side=bottom]:max-w-none')
  })

  it('takes the padding of the popover beside a button only, and a place for its Close wherever it is', async () => {
    const show = async (device: typeof PHONE | typeof DESKTOP) => {
      stubScreen(device)
      const view = render(
        <ResponsivePopover>
          <ResponsivePopoverTrigger>Get</ResponsivePopoverTrigger>
          <ResponsivePopoverContent closeLabel='Schließen' className='p-5' closeClassName='top-8.5'>
            {words}
          </ResponsivePopoverContent>
        </ResponsivePopover>
      )
      await userEvent.click(screen.getByRole('button', { name: 'Get' }))
      const popup = await screen.findByRole('dialog')
      const seen = { popup: popup.className, close: screen.getByRole('button', { name: 'Schließen' }).className }
      view.unmount()
      return seen
    }

    const sheet = await show(PHONE)
    // A sheet pads what is in it itself, under its grabber.
    expect(sheet.popup).not.toContain('p-5')
    expect(sheet.close).toContain('top-8.5')
    expect(sheet.close).not.toContain('top-4')
    const popover = await show(DESKTOP)
    expect(popover.popup).toContain('p-5')
    expect(popover.close).toContain('top-8.5')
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

  it.each([
    ['a sheet', PHONE],
    ['a popover', DESKTOP]
  ])('has a Close in its corner as %s, that a finger finds', async (_name, device) => {
    stubScreen(device)
    await open()
    const close = screen.getByRole('button', { name: 'Schließen' })

    expect(close).toHaveClass('absolute', 'after:-inset-1.5')
    expect(screen.getByRole('heading', { name: 'Choose a store' })).toHaveClass('pe-10')
    await userEvent.click(close)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('closes a popover on Escape too', async () => {
    await open()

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

describe('one popover for many triggers', () => {
  it.each([false, true])(
    'closes when the button that opened it is pressed again, with the rows inside it: %s',
    async (isInside) => {
      const onOpenChange = vi.fn()
      render(<Page onOpenChange={onOpenChange} isInside={isInside} />)
      await userEvent.click(rowButton('Beta'))
      await screen.findByRole('dialog', { name: 'Get Beta' })

      await userEvent.click(rowButton('Beta'))

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      await later()
      expect(onOpenChange.mock.calls).toEqual([[true], [false]])
    }
  )

  it("is taken over by another row's button, without closing", async () => {
    const onOpenChange = vi.fn()
    render(<Page onOpenChange={onOpenChange} />)
    await userEvent.click(rowButton('Alpha'))
    await screen.findByRole('dialog', { name: 'Get Alpha' })

    await userEvent.click(rowButton('Gamma'))

    expect(await screen.findByRole('dialog', { name: 'Get Gamma' })).toBeInTheDocument()
    await later()
    expect(onOpenChange.mock.calls).toEqual([[true]])
    expect(rowButton('Alpha')).toHaveAttribute('aria-expanded', 'false')
    expect(rowButton('Gamma')).toHaveAttribute('aria-expanded', 'true')

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(rowButton('Gamma')).toHaveFocus())
  })

  it.each([
    ['a sheet', PHONE],
    ['a popover', DESKTOP]
  ])('as %s says which button opened it, takes the focus and gives it back', async (_name, device) => {
    stubScreen(device)
    render(<Page />)
    for (const name of ['Alpha', 'Beta', 'Gamma']) {
      expect(rowButton(name)).toHaveAttribute('aria-haspopup', 'dialog')
      expect(rowButton(name)).toHaveAttribute('aria-expanded', 'false')
    }

    await userEvent.click(rowButton('Beta'))
    const popup = await screen.findByRole('dialog', { name: 'Get Beta' })

    await waitFor(() => expect(popup.contains(document.activeElement)).toBe(true))
    expect(rowButton('Beta')).toHaveAttribute('aria-expanded', 'true')
    expect(rowButton('Alpha')).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(rowButton('Beta')).toHaveFocus())
  })

  it.each([
    ['a sheet', PHONE, false],
    ['a popover', DESKTOP, false],
    ['a sheet around its rows', PHONE, true],
    ['a popover around its rows', DESKTOP, true]
  ])('as %s closes once when its row leaves the page', async (_name, device, isInside) => {
    stubScreen(device)
    const onOpenChange = vi.fn()
    render(<Page onOpenChange={onOpenChange} isInside={isInside} />)
    await userEvent.click(rowButton('Beta'))
    await screen.findByRole('dialog', { name: 'Get Beta' })

    act(() => screen.getByTestId('remove').click())

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  })

  it('stays when another row leaves the page', async () => {
    render(<Page />)
    await userEvent.click(rowButton('Alpha'))
    await screen.findByRole('dialog', { name: 'Get Alpha' })

    act(() => screen.getByTestId('remove').click())
    await later()

    expect(screen.getByRole('dialog', { name: 'Get Alpha' })).toBeInTheDocument()
  })

  it('does not open for a row that is already gone', async () => {
    render(<Page />)
    const row = rowButton('Beta')
    act(() => screen.getByTestId('remove').click())
    act(() => row.click())
    await later()

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it.each([
    ['a sheet', PHONE, 'drawer-popup'],
    ['a popover', DESKTOP, 'popover-content']
  ])('opened as the page mounts it is %s that takes the focus', async (_name, device, slot) => {
    stubScreen(device)
    render(<Page isOpenedAtOnce />)
    const popup = await screen.findByRole('dialog', { name: 'Get Alpha' })

    expect(popup).toHaveAttribute('data-slot', slot)
    await waitFor(() => expect(popup.contains(document.activeElement)).toBe(true))
  })

  it('keeps the shell it opened in, its focus included, when the screen changes', async () => {
    const turnInto = stubScreen(PHONE)
    render(<Page />)
    await userEvent.click(rowButton('Beta'))
    const popup = await screen.findByRole('dialog', { name: 'Get Beta' })
    await waitFor(() => expect(popup.contains(document.activeElement)).toBe(true))

    act(() => turnInto(DESKTOP))
    await later()

    expect(popup).toBeInTheDocument()
    expect(popup).toHaveAttribute('data-slot', 'drawer-popup')
    expect(popup.contains(document.activeElement)).toBe(true)
  })
})
