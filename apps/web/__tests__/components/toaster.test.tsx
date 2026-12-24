import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'

/**
 * The toasts are UI SDK's largest single part and nobody needs them to read a page, so they stay out of the first load.
 * They have to be there before a press all the same: a live region that arrives with its words is not always read out.
 */
/** Each test imports the toasts anew. */
const WAIT = { timeout: 4000 }

let idle: (() => void) | undefined

// The first import compiles all of it, which on a busy machine is longer than a test is given. The ones after it are quick.
beforeAll(async () => {
  await import('@altshelf/ui/components/toast')
}, 60_000)

beforeEach(() => {
  // What has been loaded is remembered by the module, so each test has its own.
  vi.resetModules()
  idle = undefined
  vi.stubGlobal('requestIdleCallback', (callback: () => void) => {
    idle = callback
    return 1
  })
  vi.stubGlobal('cancelIdleCallback', () => {
    idle = undefined
  })
})

afterEach(async () => {
  cleanup()
  const engine = await import('@altshelf/ui/components/toast')
  act(() => engine.toast.dismiss())
  vi.unstubAllGlobals()
})

async function mount() {
  const toaster = await import('@/components/toaster')
  const copy = await import('@/lib/confirm-copy')

  return {
    view: render(<toaster.Toaster label='Notifications' closeLabel='Close' />),
    confirmCopy: copy.confirmCopy
  }
}

/** It is in the page before there is a toast, and only named once it holds one. */
const region = () => document.querySelector('[data-slot="toast-region"]')
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 50)))

it('loads once the page is idle and not before, and is there with nothing to say', async () => {
  await mount()
  await settle()
  expect(region()).toBeNull()

  idle?.()

  await waitFor(() => expect(region()).toBeInTheDocument(), WAIT)
  // What reads a toast out.
  expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  expect(document.querySelector('[data-slot="toast"]')).toBeNull()
})

it('shows the toast of a press that comes before that', async () => {
  const page = await mount()

  void page.confirmCopy('Link copied')

  expect(await screen.findByRole('region', { name: 'Notifications' }, WAIT)).toHaveTextContent('Link copied')
  expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(1)
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Link copied'))
})

it('waits a moment instead where the browser cannot say when it is idle, as Safari cannot', async () => {
  vi.stubGlobal('requestIdleCallback', undefined)
  vi.stubGlobal('cancelIdleCallback', undefined)
  await mount()
  expect(region()).toBeNull()

  await waitFor(() => expect(region()).toBeInTheDocument(), WAIT)
})

it('asks for nothing once the page has gone', async () => {
  const page = await mount()

  page.view.unmount()

  expect(idle).toBeUndefined()
})

it.each(['app/[locale]/layout.tsx', 'components/toaster.tsx', 'lib/confirm-copy.ts', 'lib/toaster.ts'])(
  'is imported by no module that is in the first load: %s',
  (path) => {
    const source = readFileSync(join(import.meta.dirname, '../..', path), 'utf8')

    expect(source).not.toMatch(/^import (?!type)[^\n]*components\/toast'/m)
  }
)
