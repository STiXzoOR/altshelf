import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useDialogContext
} from '../../src/components/responsive-dialog'

/**
 * One tree for the caller, two shells underneath. What makes this worth testing rather than eyeballing is that
 * every failure mode is silent: a Title that labels nothing, a nested sheet that opens undimmed, a footer whose
 * buttons swap order between phone and desktop. None of those throw.
 */

const PHONE = 375
const DESKTOP = 1024

/**
 * Only width queries are answered. Everything else — `(pointer: coarse)`, `(prefers-reduced-motion: reduce)` —
 * reports false, because a stub built on `every()` over an empty clause list says yes to all of them and quietly
 * puts the primitives into touch mode, where Escape no longer closes anything.
 */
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
  it('is a drawer below 484px', () => {
    stubWidth(PHONE)
    open()

    expect(document.querySelector('[data-slot="drawer-content"]')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="dialog-content"]')).not.toBeInTheDocument()
  })

  it('is a centred dialog at 484px and above', () => {
    stubWidth(DESKTOP)
    open()

    expect(document.querySelector('[data-slot="dialog-content"]')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="drawer-content"]')).not.toBeInTheDocument()
  })
})

describe('the way out', () => {
  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s has a Close in the caller’s words, 32px drawn and 44 to a finger', async (_shell, width) => {
    stubWidth(width)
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
    stubWidth(PHONE)
    const drawer = open()
    const grabber = document.querySelector('[data-slot="drawer-grabber"]')
    expect(grabber).toHaveAttribute('aria-hidden', 'true')
    expect(grabber).toHaveClass('h-1.25', 'w-9', 'rounded-full')
    drawer.unmount()

    stubWidth(DESKTOP)
    open()
    expect(document.querySelector('[data-slot="drawer-grabber"]')).toBeNull()
  })

  it('a drawer’s header starts at the start and leaves the Close its room', () => {
    stubWidth(PHONE)
    open()

    expect(document.querySelector('[data-slot="drawer-header"]')).toHaveClass(
      'group-data-[side=bottom]/drawer-popup:text-start',
      'pe-14'
    )
  })

  it('a drawer with another over it keeps its contents, because the one over it may be the shorter', () => {
    stubWidth(PHONE)
    open()

    expect(document.querySelector('[data-slot="drawer-content"]')?.className).not.toMatch(/nested-open[^ ]*opacity-0/)
  })
})

describe('labelling', () => {
  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s takes its accessible name from the wrapper Title', async (_shell, width) => {
    stubWidth(width)
    open()

    expect(await screen.findByRole('dialog', { name: 'Version History' })).toBeInTheDocument()
  })

  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s takes its description from the wrapper Description', async (_shell, width) => {
    stubWidth(width)
    open()

    expect(await screen.findByRole('dialog')).toHaveAccessibleDescription('Every build of this app.')
  })
})

describe('useDialogContext', () => {
  function Closer() {
    const dialog = useDialogContext()

    return (
      <button type='button' onClick={dialog.close}>
        {dialog.isDrawer ? 'Close the drawer' : 'Close the dialog'}
      </button>
    )
  }

  const openWithCloser = (onOpenChange: (next: boolean) => void) =>
    render(
      <ResponsiveDialog open onOpenChange={onOpenChange}>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Settings</ResponsiveDialogTitle>
          <Closer />
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

  it('lets a child close without knowing its shell', async () => {
    stubWidth(DESKTOP)
    const onOpenChange = vi.fn()
    openWithCloser(onOpenChange)

    await userEvent.click(screen.getByRole('button', { name: 'Close the dialog' }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('reports which shell it is in', async () => {
    stubWidth(PHONE)
    openWithCloser(vi.fn())

    expect(await screen.findByRole('button', { name: 'Close the drawer' })).toBeInTheDocument()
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
    stubWidth(width)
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
    stubWidth(width)
    open()

    const overlay = document.querySelector(`[data-slot="${shell}-overlay"]`)
    expect(overlay).toHaveClass('data-nested:block')
    expect(overlay).not.toHaveClass('data-nested:hidden')
  })

  it('accumulates open across every enclosing responsive shell', async () => {
    stubWidth(DESKTOP)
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

  it('the sheet is full-bleed with its top corners at 24 and square at the foot, as an iOS sheet is (2026-09-07)', () => {
    stubWidth(PHONE)
    render(
      <ResponsiveDialog open>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody>Body</ResponsiveDialogBody>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

    const popup = document.querySelector('[data-slot="drawer-popup"]')
    expect(popup).toHaveClass('[--drawer-inset:0px]', 'rounded-2xl', 'data-[side=bottom]:rounded-b-none')
    expect(popup).toHaveAttribute('data-side', 'bottom')
    expect(popup).not.toHaveClass('[--drawer-inset:--spacing(2)]')
  })

  it("the drawer's body pads itself 16 around, which the header and footer leave to it; the dialog's content already does", () => {
    stubWidth(PHONE)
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

    stubWidth(DESKTOP)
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
    stubWidth(PHONE)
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
    stubWidth(PHONE)
    open()

    for (const slot of ['drawer-popup', 'drawer-overlay']) {
      const element = document.querySelector(`[data-slot="${slot}"]`)
      expect(element).toBeInTheDocument()
      expect(element!.className).not.toMatch(/(^|[\s:])-?(transition|duration-|ease-|animate-|translate-)/)
    }
  })
})

describe('preventOutsideClose', () => {
  it('routes every close through one handler rather than letting the primitive dismiss', async () => {
    stubWidth(DESKTOP)
    const onOpenChange = vi.fn()
    render(
      <ResponsiveDialog open preventOutsideClose onOpenChange={onOpenChange}>
        <ResponsiveDialogContent closeLabel='Schließen'>
          <ResponsiveDialogTitle>Add a source</ResponsiveDialogTitle>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

    await userEvent.keyboard('{Escape}')

    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('closes on Escape when it is not set', async () => {
    stubWidth(DESKTOP)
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
    stubWidth(PHONE)
    open()

    // Each part at a sheet's foot pads itself by 16 at least, so the surface adds what the inset has over that.
    expect(document.querySelector('[data-slot="drawer-popup"]')).toHaveClass(
      'data-[side=bottom]:pb-[max(0px,calc(env(safe-area-inset-bottom)-var(--spacing)*4))]'
    )
  })
})
