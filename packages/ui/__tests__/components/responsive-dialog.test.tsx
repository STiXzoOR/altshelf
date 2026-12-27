import { useState } from 'react'
import { renderToString } from 'react-dom/server'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger
} from '../../src/components/responsive-dialog'

/**
 * One tree for the caller, two shells underneath. What makes this worth testing rather than eyeballing is that
 * every failure mode is silent: a Title that labels nothing, a nested sheet that opens undimmed, a footer whose
 * buttons swap order between phone and desktop. None of those throw.
 */

const PHONE = 375
const DESKTOP = 1024

afterEach(() => {
  vi.unstubAllGlobals()
})

const open = () =>
  render(
    <ResponsiveDialog open>
      <ResponsiveDialogContent closeLabel='Schließen'>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Version History</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Every build of this app.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>rows</ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )

const source = readFileSync(join(import.meta.dirname, '../../src/components/responsive-dialog.tsx'), 'utf8')

describe('the shell', () => {
  it.each([
    ['a phone', { width: 390, height: 844, hasTouch: true }],
    ['a phone on its side', { width: 900, height: 400, hasTouch: true }],
    ['a window no wider than a phone', { width: 600 }]
  ])('is a drawer on a phone, by device class not width: %s', (_name, device) => {
    stubScreen(device)
    open()

    expect(document.querySelector('[data-slot="drawer-content"]')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="dialog-content"]')).not.toBeInTheDocument()
  })

  it.each([
    ['an iPad in portrait', { width: 768, height: 1024, hasTouch: true }],
    ['a desktop', { width: DESKTOP }]
  ])('is a centred dialog on %s', (_name, device) => {
    stubScreen(device)
    open()

    expect(document.querySelector('[data-slot="dialog-content"]')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="drawer-content"]')).not.toBeInTheDocument()
  })
})

describe('a screen that becomes another class', () => {
  interface FormProps {
    onOpenChangeComplete?: (open: boolean) => void
  }

  function Form(props: FormProps) {
    const [isOpen, setIsOpen] = useState(true)

    return (
      <>
        <button type='button' onClick={() => setIsOpen(true)}>
          Add
        </button>
        <ResponsiveDialog open={isOpen} onOpenChange={setIsOpen} {...props}>
          <ResponsiveDialogContent closeLabel='Schließen'>
            <ResponsiveDialogTitle>Add a source</ResponsiveDialogTitle>
            <input aria-label='Address' />
          </ResponsiveDialogContent>
        </ResponsiveDialog>
      </>
    )
  }

  it('leaves an open form as it is, in the shell it opened in', async () => {
    const resize = stubScreen({ width: 900 })
    render(<Form />)
    await userEvent.type(screen.getByLabelText('Address'), 'https://example.test')
    act(() => resize({ width: 600 }))

    expect(screen.getByLabelText('Address')).toHaveValue('https://example.test')
    expect(document.querySelector('[data-slot="dialog-content"]')).toBeInTheDocument()
  })

  it('opens in the right shell on a page that comes from the server with it open', async () => {
    stubScreen({ width: PHONE })
    const container = document.createElement('div')
    document.body.append(container)
    container.innerHTML = renderToString(<Form />)
    render(<Form />, { container, hydrate: true })

    await waitFor(() => expect(document.querySelector('[data-slot="drawer-content"]')).toBeInTheDocument())
    expect(screen.getByRole('dialog')).toHaveAttribute('data-presentation', 'sheet')
    expect(document.querySelector('[data-slot="dialog-content"]')).not.toBeInTheDocument()
  })

  it('leaves the button that opens it as it is, or a tap on it as the phone is recognised would be lost', async () => {
    const turnInto = stubScreen({ width: 900 })
    render(
      <ResponsiveDialog>
        <ResponsiveDialogTrigger>Settings</ResponsiveDialogTrigger>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Settings</ResponsiveDialogTitle>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )
    const button = screen.getByRole('button', { name: 'Settings' })
    act(() => turnInto({ width: PHONE }))

    expect(screen.getByRole('button', { name: 'Settings' })).toBe(button)
    await userEvent.click(button)
    expect(await screen.findByRole('dialog')).toHaveAttribute('data-presentation', 'sheet')
  })

  it('tells its caller that it stands and that it has gone, and lets go of its shell all the same', async () => {
    const resize = stubScreen({ width: 900 })
    const onOpenChangeComplete = vi.fn<(open: boolean) => void>()
    render(<Form onOpenChangeComplete={onOpenChangeComplete} />)

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false))
    act(() => resize({ width: 600 }))
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(document.querySelector('[data-slot="drawer-content"]')).toBeInTheDocument())
    await waitFor(() => expect(onOpenChangeComplete).toHaveBeenLastCalledWith(true))
  })

  it('opens in the other shell the next time', async () => {
    const resize = stubScreen({ width: 900 })
    render(<Form />)
    await userEvent.type(screen.getByLabelText('Address'), 'https://example.test')
    act(() => resize({ width: 600 }))
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await userEvent.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(document.querySelector('[data-slot="drawer-content"]')).toBeInTheDocument())
    expect(screen.getByRole('dialog')).toHaveAttribute('data-presentation', 'sheet')
  })
})

describe('the way out', () => {
  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s has a Close in the caller’s words, 32px drawn and 44 to a finger', async (_shell, width) => {
    stubScreen({ width })
    const onOpenChange = vi.fn()
    render(
      <ResponsiveDialog open onOpenChange={onOpenChange}>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Version History</ResponsiveDialogTitle>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )
    const close = await screen.findByRole('button', { name: 'Schließen' })

    expect(close).toHaveClass('absolute', 'size-8', 'after:absolute', 'after:-inset-1.5')
    await userEvent.click(close)
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })

  it('a drawer says that a finger can move it, and a dialog does not', () => {
    stubScreen({ width: PHONE })
    const drawer = open()
    const grabber = document.querySelector('[data-slot="drawer-grabber"]')
    expect(grabber).toHaveAttribute('aria-hidden', 'true')
    expect(grabber).toHaveClass('h-1.25', 'w-9', 'rounded-full')
    // With so little room over a keyboard that the head goes, it would lie across the field.
    expect(grabber).toHaveClass('in-data-keyboard:max-h-(--drawer-head)')
    drawer.unmount()

    stubScreen({ width: DESKTOP })
    open()
    expect(document.querySelector('[data-slot="drawer-grabber"]')).toBeNull()
  })

  it('a drawer’s header starts at the start and leaves the Close its room', () => {
    stubScreen({ width: PHONE })
    open()

    expect(document.querySelector('[data-slot="drawer-header"]')).toHaveClass(
      'group-data-[side=bottom]/drawer-popup:text-start',
      'pe-14'
    )
  })

  it('a drawer with another over it keeps its contents, because the one over it may be the shorter', () => {
    stubScreen({ width: PHONE })
    open()

    expect(document.querySelector('[data-slot="drawer-content"]')?.className).not.toMatch(/nested-open[^ ]*opacity-0/)
  })
})

describe('labelling', () => {
  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s takes its accessible name from the wrapper Title', async (_shell, width) => {
    stubScreen({ width })
    open()

    expect(await screen.findByRole('dialog', { name: 'Version History' })).toBeInTheDocument()
  })

  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s takes its description from the wrapper Description', async (_shell, width) => {
    stubScreen({ width })
    open()

    expect(await screen.findByRole('dialog')).toHaveAccessibleDescription('Every build of this app.')
  })
})

describe('a Close among the answers', () => {
  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('closes the %s and says which it is in', async (shell, width) => {
    stubScreen({ width })
    const onOpenChange = vi.fn()
    render(
      <ResponsiveDialog open onOpenChange={onOpenChange}>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Settings</ResponsiveDialogTitle>
          <ResponsiveDialogClose>Done</ResponsiveDialogClose>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )
    const close = await screen.findByRole('button', { name: 'Done' })

    expect(close).toHaveAttribute('data-slot', `${shell}-close`)
    await userEvent.click(close)
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })
})

describe('the nested-shell backdrop', () => {
  function Nested() {
    return (
      <ResponsiveDialog open>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Outer</ResponsiveDialogTitle>
          <ResponsiveDialog open>
            <ResponsiveDialogContent closeLabel='Schließen'>
              <ResponsiveDialogTitle>Inner</ResponsiveDialogTitle>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )
  }

  /** `data-nested:hidden` is every overlay's; a shell that has to dim the page itself says `data-nested:block`. */
  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('draws no second backdrop over an open %s', async (shell, width) => {
    stubScreen({ width })
    render(<Nested />)
    await screen.findByRole('dialog', { name: 'Inner' })

    // The backdrop learns that it is nested after its dialog is there.
    const inner = await waitFor(() => {
      const backdrop = document.querySelector(`[data-slot="${shell}-overlay"][data-nested]`)
      expect(backdrop).not.toBeNull()
      return backdrop
    })
    expect(inner).toHaveClass('data-nested:hidden')
    expect(inner).not.toHaveClass('data-nested:block')
  })

  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('forces its own backdrop when nothing above the %s is open', (shell, width) => {
    stubScreen({ width })
    open()

    const overlay = document.querySelector(`[data-slot="${shell}-overlay"]`)
    expect(overlay).toHaveClass('data-nested:block')
    expect(overlay).not.toHaveClass('data-nested:hidden')
  })

  it('hides the dialog under another, which may be the taller of the two', async () => {
    stubScreen({ width: DESKTOP })
    render(<Nested />)
    await screen.findByRole('dialog', { name: 'Inner' })

    const under = await waitFor(() => {
      const element = document.querySelector('[data-slot="dialog-content"][data-nested-open]')
      expect(element).not.toBeNull()
      return element
    })
    // Clipped and not `invisible`, so that the focus can go back to the button in it the moment the other closes.
    expect(under).toHaveClass('data-nested-open:[clip-path:inset(50%)]')
    expect(under).toHaveTextContent('Outer')
  })

  it('dims the sheet under another with a layer over it, because a filter would put its glass out', async () => {
    stubScreen({ width: PHONE })
    render(<Nested />)
    await screen.findByRole('dialog', { name: 'Inner' })

    const sheet = document.querySelector('[data-slot="drawer-popup"]')
    // UI SDK counts what stands over it in `--drawer-stack`, a popover too, for which it writes no `data-nested-open`.
    expect(sheet).toHaveClass(
      'after:bg-black/15',
      '[--sheet-dim:min(1,var(--drawer-stack,0))]',
      'after:opacity-(--sheet-dim)'
    )
    // An opacity belongs on that layer alone.
    expect([...(sheet?.classList ?? [])].filter((name) => /brightness|opacity/.test(name))).toEqual([
      'after:opacity-(--sheet-dim)'
    ])
  })

  it('accumulates open across every enclosing responsive shell', async () => {
    stubScreen({ width: DESKTOP })
    render(<Nested />)

    expect(await screen.findByRole('dialog', { name: 'Inner' })).toBeInTheDocument()
  })
})

describe('what each shell adds', () => {
  it('the drawer caps its height with a variable the primitive reads, not an overriding class', () => {
    expect(source).toContain('--drawer-content-max-height')
    expect(source).toContain('92dvh')
    expect(source).not.toMatch(/max-h-\[92dvh]/)
  })

  it('the sheet floats 8px in from every edge of the screen, at 38px corners', () => {
    stubScreen({ width: PHONE })
    open()

    const popup = document.querySelector('[data-slot="drawer-popup"]')
    expect(popup).toHaveClass('[--drawer-inset:--spacing(2)]', 'mx-(--drawer-inset)', 'rounded-5xl')
    expect(popup).toHaveAttribute('data-side', 'bottom')
    expect(popup).not.toHaveClass('data-[side=bottom]:rounded-b-none')
    // UI SDK leaves a margin under it out of its resting place, so the lift is a `transform`. It comes and goes with the
    // sheet, or the last 8px of one that has left would still be on the screen.
    expect(popup).toHaveClass('data-[side=bottom]:[--drawer-lift:calc(var(--drawer-inset)*-1)]')
    expect(popup?.className).toContain('translateY(calc(var(--drawer-progress,1)*var(--drawer-lift)')
  })

  it("the drawer's body pads itself 16 around, which the header and footer leave to it; the dialog's content already does", () => {
    stubScreen({ width: PHONE })
    const phone = render(
      <ResponsiveDialog open>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
          <ResponsiveDialogBody>Body</ResponsiveDialogBody>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )
    expect(document.querySelector('[data-slot="responsive-dialog-body"]')).toHaveClass('p-4')
    phone.unmount()

    stubScreen({ width: DESKTOP })
    render(
      <ResponsiveDialog open>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
          <ResponsiveDialogBody>Body</ResponsiveDialogBody>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )
    expect(document.querySelector('[data-slot="responsive-dialog-body"]')).not.toHaveClass('p-4')
  })

  it('Content sets no width of its own', () => {
    // The prose above `ResponsiveDialogContent` names `sm:max-w-*` as the caller's escape hatch, so comments come
    // out before matching; otherwise the documentation fails its own assertion.
    const code = source.replaceAll(/\/\*[\s\S]*?\*\//g, '').replaceAll(/\/\/.*/g, '')

    expect(code).not.toMatch(/max-w-/)
    expect(code).not.toMatch(/\bw-(full|screen|\d)/)
  })

  it('the footer stacks in the same order in both shells', () => {
    stubScreen({ width: PHONE })
    render(
      <ResponsiveDialog open>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Remove</ResponsiveDialogTitle>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
            <button type='button'>Remove</button>
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

    expect(document.querySelector('[data-slot="drawer-footer"]')).toHaveClass('flex-col-reverse')
  })

  it('leaves the motion of the sheet to UI SDK, which follows the finger and settles on a spring', () => {
    // A transition on the surface would lag behind the `translate` UI SDK writes on every frame of a swipe, and one
    // on the backdrop behind its opacity. Neither has one, and the surface sets no `translate` of its own.
    stubScreen({ width: PHONE })
    open()

    for (const slot of ['drawer-popup', 'drawer-overlay']) {
      const element = document.querySelector(`[data-slot="${slot}"]`)
      expect(element).toBeInTheDocument()
      expect(element!.className).not.toMatch(/(^|[\s:])-?(transition|duration-|ease-|animate-|translate-)/)
    }
  })
})

describe('over the on-screen keyboard', () => {
  it('a dialog keeps its height and the middle of the screen while a reader has zoomed in', () => {
    stubScreen({ width: DESKTOP })
    open()

    // The part on screen is narrower than the page only in a zoom, and then the limit is the whole screen.
    expect(document.querySelector('[data-slot="dialog-content"]')).toHaveClass(
      'data-keyboard:[--dialog-zoomed:min(100dvh,calc(max(0px,100vw-var(--visual-viewport-width)-1px)*99))]',
      'data-keyboard:top-[clamp(calc(var(--dialog-middle)-var(--dialog-zoomed)),50%,calc(var(--dialog-middle)+var(--dialog-zoomed)))]',
      'data-keyboard:max-h-[calc(min(100dvh,var(--visual-viewport-height)+var(--dialog-zoomed))-var(--spacing)*8)]'
    )
  })
})

describe('where the focus goes as it opens', () => {
  const tree = (isOpen: boolean) => (
    <ResponsiveDialog open={isOpen}>
      <ResponsiveDialogContent closeLabel='Schließen' initialFocus='content'>
        <ResponsiveDialogTitle>Submit</ResponsiveDialogTitle>
        <ResponsiveDialogBody>
          <input aria-label='Address' />
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )

  it('a sheet told to keep the focus has it itself, so no keyboard comes under it on its way up', async () => {
    stubScreen({ width: PHONE })
    const view = render(tree(false))
    view.rerender(tree(true))

    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus())
  })

  it('a dialog has no way up, and its first field has the focus at once whatever a sheet is told', async () => {
    stubScreen({ width: DESKTOP })
    const focused: (string | null)[] = []
    const note = (event: FocusEvent) => focused.push((event.target as Element).getAttribute('aria-label'))
    document.addEventListener('focusin', note)
    const view = render(tree(false))
    view.rerender(tree(true))

    await waitFor(() => expect(screen.getByLabelText('Address')).toHaveFocus())
    document.removeEventListener('focusin', note)
    expect(focused).toEqual(['Address'])
  })
})

describe('closing', () => {
  it('closes on Escape', async () => {
    stubScreen({ width: DESKTOP })
    const onOpenChange = vi.fn()
    render(
      <ResponsiveDialog open onOpenChange={onOpenChange}>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Add a source</ResponsiveDialogTitle>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

    await userEvent.keyboard('{Escape}')

    // UI SDK hands its own details along as a second argument; the caller's handler is free to ignore it.
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything())
  })

  it('keeps the foot of a phone sheet out of the home indicator, whatever stands there', () => {
    stubScreen({ width: PHONE })
    open()

    // The sheet stands 8 up, and each part at its foot pads itself by 16 at least: this is what the inset has over both.
    expect(document.querySelector('[data-slot="drawer-popup"]')).toHaveClass(
      'data-[side=bottom]:pb-[max(0px,calc(env(safe-area-inset-bottom)-var(--spacing)*6))]'
    )
  })
})
