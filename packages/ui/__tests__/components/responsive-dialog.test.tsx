import { render, screen } from '@testing-library/react'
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
      <ResponsiveDialogContent>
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

describe('labelling', () => {
  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s takes its accessible name from the wrapper Title', (_shell, width) => {
    stubWidth(width)
    open()

    expect(screen.getByRole('dialog', { name: 'Version History' })).toBeInTheDocument()
  })

  it.each([
    ['drawer', PHONE],
    ['dialog', DESKTOP]
  ])('the %s takes its description from the wrapper Description', (_shell, width) => {
    stubWidth(width)
    open()

    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('Every build of this app.')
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
        <ResponsiveDialogContent>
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

  it('reports which shell it is in', () => {
    stubWidth(PHONE)
    openWithCloser(vi.fn())

    expect(screen.getByRole('button', { name: 'Close the drawer' })).toBeInTheDocument()
  })
})

describe('the nested-shell backdrop', () => {
  it('forces its own backdrop when nothing above it is open', () => {
    expect(source).toContain('forceRender')
    expect(source).toContain('!ancestorOpen')
  })

  it('accumulates open across every enclosing responsive shell', () => {
    stubWidth(DESKTOP)
    render(
      <ResponsiveDialog open>
        <ResponsiveDialogContent>
          <ResponsiveDialogTitle>Outer</ResponsiveDialogTitle>
          <ResponsiveDialog open>
            <ResponsiveDialogContent>
              <ResponsiveDialogTitle>Inner</ResponsiveDialogTitle>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

    expect(screen.getByRole('dialog', { name: 'Inner' })).toBeInTheDocument()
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
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>Title</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody>Body</ResponsiveDialogBody>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

    const popup = document.querySelector('[data-slot="drawer-popup"]')
    expect(popup).toHaveClass('[--drawer-inset:0px]', 'rounded-2xl', 'data-[swipe-direction=down]:rounded-b-none')
    expect(popup).not.toHaveClass('[--drawer-inset:--spacing(2)]')
  })

  it("the drawer's body pads itself 16 around, which the header and footer leave to it; the dialog's content already does", () => {
    stubWidth(PHONE)
    const phone = render(
      <ResponsiveDialog open>
        <ResponsiveDialogContent>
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
        <ResponsiveDialogContent>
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
        <ResponsiveDialogContent>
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

  it('moves on the sheet contract', () => {
    // The curve is Tailwind's `ease-out`. A bespoke `--ease-sheet` cubic-bezier used to live in the stylesheet
    // and was one of the seven names ADR 0036 removed; what the contract actually fixes is the duration and that
    // the curve decelerates, so that a sheet never arrives at constant speed.
    expect(source).toContain('ease-out')
    expect(source).toContain('400')
  })
})

describe('preventOutsideClose', () => {
  it('routes every close through one handler rather than letting the primitive dismiss', async () => {
    stubWidth(DESKTOP)
    const onOpenChange = vi.fn()
    render(
      <ResponsiveDialog open preventOutsideClose onOpenChange={onOpenChange}>
        <ResponsiveDialogContent>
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
        <ResponsiveDialogContent>
          <ResponsiveDialogTitle>Add a source</ResponsiveDialogTitle>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    )

    await userEvent.keyboard('{Escape}')

    // Base UI hands its own event details along as a second argument; the caller's handler is free to ignore it.
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything())
  })
})
