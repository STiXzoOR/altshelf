import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toaster } from '@/components/toaster'
import * as toaster from '@/lib/toaster'
import { AppUpdate } from '@/modules/shell/app-update'
import { render } from '../../helpers/render'

/** What the site tells a reader about a newer version of itself, and what it does without a word. */
const reload = vi.fn<() => void>()
vi.mock('@/lib/reload', () => ({ reload: () => reload() }))

const HERE = 'site-1'
const NEXT = 'site-2'

type Message = { type: string; page?: string; deployment?: string }

/** A worker of one version, which answers as `app/sw.ts` does. */
class FakeWorker extends EventTarget {
  state = 'installed'
  told: Message[] = []
  isKept = false
  hasNewer: () => boolean | Promise<boolean> = () => false
  revision: string
  constructor(revision: string) {
    super()
    this.revision = revision
  }
  postMessage(message: Message, ports: MessagePort[] = []) {
    this.told.push(message)
    if (message.type === 'SKIP_WAITING') {
      takeOver(this)
    }
    const port = ports[0]
    if (port !== undefined) {
      const answers: Record<string, () => unknown> = {
        REVISION: () => this.revision,
        KEPT_FROM: () => (this.isKept ? 'run-1' : undefined),
        RENEW: () => this.hasNewer()
      }
      void Promise.resolve(answers[message.type]?.()).then((answer) => port.postMessage(answer))
    }
  }
  was(type: string) {
    return this.told.filter((message) => message.type === type).length
  }
}

class Registration extends EventTarget {
  waiting: FakeWorker | null = null
  installing: FakeWorker | null = null
  update = vi.fn<() => Promise<void>>(async () => {})
}

class Container extends EventTarget {
  controller: FakeWorker | null = null
  ready: Promise<Registration>
  constructor(registration: Registration) {
    super()
    this.ready = Promise.resolve(registration)
  }
}

let registration: Registration
let container: Container
let holdsBack = false

function takeOver(worker: FakeWorker) {
  if (holdsBack) {
    return
  }
  registration.waiting = null
  container.controller = worker
  container.dispatchEvent(new Event('controllerchange'))
}

const settle = async (milliseconds = 30) =>
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, milliseconds))
  })

const at = (pathname: string, beside?: React.ReactNode) => (
  <PathnameContext.Provider value={pathname}>
    <AppUpdate revision={HERE} />
    <Toaster label='Notifications' closeLabel='Close' />
    {beside}
  </PathnameContext.Provider>
)

async function show(beside?: React.ReactNode) {
  const view = render(at('/', beside))
  await settle()
  return view
}

const online = (isOnline: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline)
  act(() => {
    window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'))
  })
}

const UPDATED = 'AltShelf has been updated'
const PAGE_UPDATED = 'This page has been updated'
/** The toast and not the region that reads it out, which has the same words. */
const IN_TOAST = { selector: '[data-slot="toast-title"]' }

beforeEach(() => {
  registration = new Registration()
  container = new Container(registration)
  container.controller = new FakeWorker(HERE)
  holdsBack = false
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: container })
  window.history.replaceState(null, '', '/')
})

afterEach(async () => {
  vi.restoreAllMocks()
  const toasts = await toaster.loadToast()
  act(() => toasts.toast.dismiss())
  reload.mockClear()
  Reflect.deleteProperty(navigator, 'serviceWorker')
})

describe('a new version of the site', () => {
  it('is said once it waits, stays, and never reloads by itself', async () => {
    registration.waiting = new FakeWorker(NEXT)
    await show()

    expect(await screen.findByText(UPDATED, IN_TOAST)).toBeInTheDocument()
    await settle(200)
    expect(screen.getByText(UPDATED, IN_TOAST)).toBeInTheDocument()
    expect(registration.waiting?.was('SKIP_WAITING')).toBe(0)
    expect(reload).not.toHaveBeenCalled()
  })

  it('is said of one that arrives while the page is open', async () => {
    await show()
    const next = new FakeWorker(NEXT)
    next.state = 'installing'
    registration.installing = next
    registration.dispatchEvent(new Event('updatefound'))
    await settle()
    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()

    next.state = 'installed'
    registration.waiting = next
    next.dispatchEvent(new Event('statechange'))
    expect(await screen.findByText(UPDATED, IN_TOAST)).toBeInTheDocument()
  })

  it('reloads only once the new worker has taken over', async () => {
    const next = new FakeWorker(NEXT)
    registration.waiting = next
    holdsBack = true
    await show()
    await userEvent.click(await screen.findByRole('button', { name: 'Reload' }))
    await settle()
    expect(next.was('SKIP_WAITING')).toBe(1)
    expect(reload).not.toHaveBeenCalled()

    holdsBack = false
    takeOver(next)
    await settle()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('reloads with another tab that is of the old version, and not one that is of the new', async () => {
    await show()
    const other = new BroadcastChannel('altshelf-update')
    other.postMessage(HERE)
    await settle()
    expect(reload).not.toHaveBeenCalled()

    other.postMessage(NEXT)
    await settle()
    expect(reload).toHaveBeenCalledOnce()
    other.close()
  })

  it('is taken without a word by a page that is already of it', async () => {
    const next = new FakeWorker(HERE)
    registration.waiting = next
    await show()

    expect(next.was('SKIP_WAITING')).toBe(1)
    await settle(1200)
    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()
    expect(reload).not.toHaveBeenCalled()
  })

  it('waits for a sheet to close', async () => {
    registration.waiting = new FakeWorker(NEXT)
    const view = await show(<div role='dialog' />)
    await settle(1200)
    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()

    view.rerender(at('/'))
    expect(await screen.findByText(UPDATED, IN_TOAST, { timeout: 3000 })).toBeInTheDocument()
  })

  it('is looked for when the reader comes back after an hour', async () => {
    const now = vi.spyOn(Date, 'now').mockReturnValue(0)
    await show()
    const comeBack = () => act(() => void document.dispatchEvent(new Event('visibilitychange')))
    comeBack()
    await settle()
    expect(registration.update).not.toHaveBeenCalled()

    now.mockReturnValue(61 * 60 * 1000)
    comeBack()
    await settle()
    expect(registration.update).toHaveBeenCalledOnce()
  })
})

describe('a kept page that was shown', () => {
  const worker = () => container.controller as FakeWorker

  it('is left alone where it came from the network', async () => {
    worker().hasNewer = () => true
    await show()

    expect(worker().was('RENEW')).toBe(0)
  })

  it('is taken by itself where nobody has touched it', async () => {
    worker().isKept = true
    worker().hasNewer = () => true
    await show()

    expect(worker().told).toContainEqual({ type: 'RENEW', page: '/', deployment: 'run-1' })
    expect(reload).toHaveBeenCalledOnce()
  })

  it('stays where there is nothing newer', async () => {
    worker().isKept = true
    await show()

    expect(reload).not.toHaveBeenCalled()
    expect(screen.queryByText(PAGE_UPDATED, IN_TOAST)).toBeNull()
  })

  it.each([
    ['scrolled', () => window.dispatchEvent(new Event('scroll'))],
    ['pressed something', () => window.dispatchEvent(new Event('pointerdown'))],
    ['typed', () => window.dispatchEvent(new Event('keydown'))]
  ])('says so to a reader who has %s, and is shown when they ask', async (_, touch) => {
    let answer: (isNewer: boolean) => void = () => undefined
    worker().isKept = true
    worker().hasNewer = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    await show()
    act(() => void touch())
    answer(true)

    expect(await screen.findByText(PAGE_UPDATED, IN_TOAST)).toBeInTheDocument()
    expect(reload).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Show' }))
    expect(reload).toHaveBeenCalledOnce()
  })

  it('is asked for again when the network is back', async () => {
    worker().isKept = true
    worker().hasNewer = () => true
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await show()
    expect(worker().was('RENEW')).toBe(0)

    online(true)
    await settle()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('is forgotten once the reader has gone to another page', async () => {
    let answer: (isNewer: boolean) => void = () => undefined
    worker().isKept = true
    worker().hasNewer = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    const view = await show()
    view.rerender(at('/apps'))
    answer(true)
    await settle(1200)

    expect(reload).not.toHaveBeenCalled()
    expect(screen.queryByText(PAGE_UPDATED, IN_TOAST)).toBeNull()
  })

  it('is taken where the toast to say so is one of the files that are gone', async () => {
    vi.spyOn(toaster, 'loadToast').mockRejectedValue(new Error('gone'))
    worker().isKept = true
    worker().hasNewer = () => {
      window.dispatchEvent(new Event('scroll'))
      return true
    }
    await show()
    await settle(50)

    expect(reload).toHaveBeenCalledOnce()
  })
})

it('does nothing where there is no service worker', async () => {
  Reflect.deleteProperty(navigator, 'serviceWorker')
  await show()

  expect(reload).not.toHaveBeenCalled()
})
