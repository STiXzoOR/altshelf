import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { NextIntlClientProvider } from 'next-intl'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Toaster } from '@/components/toaster'
import * as toaster from '@/lib/toaster'
import german from '@/messages/de.json' with { type: 'json' }
import { AppUpdate } from '@/modules/shell/app-update'
import { useTyping } from '@/modules/shell/typing'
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
  hasNewer: () => boolean | 'unanswered' | Promise<boolean> = () => false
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

/** Somebody is filling in the form. */
function Form() {
  useTyping(true)
  return null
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
const LATER = 'Reloads when you’re back online'
const PAGE_UPDATED = 'This page has been updated'
/** The toast and not the region that reads it out, which has the same words. */
const IN_TOAST = { selector: '[data-slot="toast-title"]' }

/** What another tab says once the reader has pressed "Reload" there. */
async function hear(version: string): Promise<void> {
  const other = new BroadcastChannel('altshelf-update')
  other.postMessage(version)
  await settle()
  other.close()
}

/** A new worker that is being installed. `settle` has it wait, in place of the one that did. */
function arrives(version: string, isSound = true) {
  const worker = new FakeWorker(version)
  worker.state = 'installing'
  registration.installing = worker
  registration.dispatchEvent(new Event('updatefound'))

  return {
    worker,
    settle: () => {
      if (isSound) {
        worker.state = 'installed'
        registration.waiting = worker
        worker.dispatchEvent(new Event('statechange'))
      }
    }
  }
}

beforeEach(() => {
  registration = new Registration()
  container = new Container(registration)
  container.controller = new FakeWorker(HERE)
  holdsBack = false
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: container })
  window.history.replaceState(null, '', '/')
  sessionStorage.clear()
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
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('reloads after a while where the new worker does not take over', async () => {
    registration.waiting = new FakeWorker(NEXT)
    holdsBack = true
    await show()
    const button = await screen.findByRole('button', { name: 'Reload' })
    vi.useFakeTimers({ shouldAdvanceTime: true })
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(button)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(reload).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    vi.useRealTimers()

    expect(reload).toHaveBeenCalledOnce()
  })

  it('waits for the network when it is asked for without one, and says so', async () => {
    const next = new FakeWorker(NEXT)
    registration.waiting = next
    await show()
    const button = await screen.findByRole('button', { name: 'Reload' })
    online(false)
    await userEvent.click(button)

    expect(await screen.findByText(LATER, IN_TOAST)).toBeInTheDocument()
    await settle(400)
    expect(next.was('SKIP_WAITING')).toBe(0)
    expect(reload).not.toHaveBeenCalled()

    online(true)
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
    expect(next.was('SKIP_WAITING')).toBe(1)
  })

  it.each([
    ['a press', async () => await userEvent.click(screen.getByRole('button', { name: 'Reload' }))],
    ['F6 and Enter', async () => await userEvent.keyboard('{F6}{Tab}{Enter}')]
  ])('reloads at once in the tab that asked, by %s from a field', async (_, press) => {
    registration.waiting = new FakeWorker(NEXT)
    await show(<input aria-label='Search' />)
    await screen.findByRole('button', { name: 'Reload' })
    await userEvent.click(screen.getByRole('textbox'))
    await press()
    // UI SDK gives the field its focus back, and a field in use is what the other tabs wait for.
    await settle(100)

    expect(reload).toHaveBeenCalledOnce()
  })

  it.each([
    ['a form that was begun', <Form key='form' />],
    ['a sheet that was opened', <div key='sheet' role='dialog' />]
  ])('is no longer that press once it had to wait for the network: %s meanwhile holds it back', async (_, begun) => {
    registration.waiting = new FakeWorker(NEXT)
    const view = await show()
    const button = await screen.findByRole('button', { name: 'Reload' })
    online(false)
    await userEvent.click(button)
    expect(await screen.findByText(LATER, IN_TOAST)).toBeInTheDocument()
    view.rerender(at('/', begun))
    online(true)
    await settle(800)
    expect(reload).not.toHaveBeenCalled()

    view.rerender(at('/'))
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('reloads no tab without a network, whichever was pressed', async () => {
    await show()
    online(false)
    await hear(NEXT)
    await settle(400)
    expect(reload).not.toHaveBeenCalled()

    online(true)
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('waits for a sheet in a tab that was not pressed, and takes its own notice away', async () => {
    registration.waiting = new FakeWorker(NEXT)
    const view = await show()
    expect(await screen.findByText(UPDATED, IN_TOAST)).toBeInTheDocument()
    view.rerender(at('/', <div role='dialog' />))
    await hear(NEXT)
    await settle(500)
    expect(reload).not.toHaveBeenCalled()
    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()

    view.rerender(at('/'))
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('leaves the page alone that is opening a shared link, until it has gone on', async () => {
    window.history.replaceState(null, '', '/de/share')
    await show()
    await hear(NEXT)
    await settle(400)
    expect(reload).not.toHaveBeenCalled()

    window.history.replaceState(null, '', '/de/apps')
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('is said once: one that was closed stays closed, and the next one speaks', async () => {
    const second = arrives(NEXT)
    await show()
    second.settle()
    expect(await screen.findByText(UPDATED, IN_TOAST)).toBeInTheDocument()
    const third = arrives('site-3')
    second.worker.state = 'redundant'
    second.worker.dispatchEvent(new Event('statechange'))
    third.settle()
    await settle()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    await settle(1500)
    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()

    // One that fails to install changes nothing about the one that waits.
    const failed = arrives('site-4', false)
    failed.worker.state = 'redundant'
    failed.worker.dispatchEvent(new Event('statechange'))
    await settle(1500)
    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()

    arrives('site-5').settle()
    expect(await screen.findByText(UPDATED, IN_TOAST)).toBeInTheDocument()
  })

  it('stays closed in a page that is opened after it', async () => {
    registration.waiting = new FakeWorker(NEXT)
    const view = await show()
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }))
    await settle(400)
    view.unmount()
    await show()
    await settle(400)

    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()
  })

  it('is taken back when the site goes back to the version the page has', async () => {
    registration.waiting = new FakeWorker(NEXT)
    await show()
    expect(await screen.findByText(UPDATED, IN_TOAST)).toBeInTheDocument()
    const back = arrives(HERE)
    back.settle()
    await settle(500)

    expect(back.worker.was('SKIP_WAITING')).toBe(1)
    expect(screen.queryByText(UPDATED, IN_TOAST)).toBeNull()
    expect(reload).not.toHaveBeenCalled()
  })

  it('hears the other tabs again after the page was put away and brought back', async () => {
    await show()
    act(() => void window.dispatchEvent(new Event('pagehide')))
    await hear(NEXT)
    expect(reload).not.toHaveBeenCalled()

    act(() => void window.dispatchEvent(new Event('pageshow')))
    await hear(NEXT)
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('speaks German to a German reader', async () => {
    registration.waiting = new FakeWorker(NEXT)
    render(
      <NextIntlClientProvider locale='de' messages={german}>
        {at('/de')}
      </NextIntlClientProvider>
    )
    expect(await screen.findByText('AltShelf wurde aktualisiert', IN_TOAST)).toBeInTheDocument()
    online(false)
    await userEvent.click(screen.getByRole('button', { name: 'Neu laden' }))

    expect(await screen.findByText('Wird neu geladen, sobald du wieder online bist', IN_TOAST)).toBeInTheDocument()
    online(true)
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('reloads with another tab that is of the old version, and not one that is of the new', async () => {
    await show()
    const other = new BroadcastChannel('altshelf-update')
    other.postMessage(HERE)
    await settle()
    expect(reload).not.toHaveBeenCalled()

    other.postMessage(NEXT)
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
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

  it('is taken by itself though the site’s own notice came first, which nobody has touched either', async () => {
    let answer: (isNewer: boolean) => void = () => undefined
    registration.waiting = new FakeWorker(NEXT)
    worker().isKept = true
    worker().hasNewer = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    await show()
    expect(await screen.findByText(UPDATED, IN_TOAST)).toBeInTheDocument()
    answer(true)
    await settle()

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
    ['moved a shelf', () => screen.getByTestId('shelf').dispatchEvent(new Event('scroll'))],
    ['gone to a control with a screen reader', () => screen.getByTestId('shelf').focus()],
    ['pressed something', () => window.dispatchEvent(new Event('pointerdown'))],
    ['typed', () => window.dispatchEvent(new Event('keydown'))]
  ])('says so to a reader who has %s, and is shown when they ask', async (_, touch) => {
    let answer: (isNewer: boolean) => void = () => undefined
    worker().isKept = true
    worker().hasNewer = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    await show(<ul data-testid='shelf' tabIndex={-1} />)
    act(() => touch())
    answer(true)

    expect(await screen.findByText(PAGE_UPDATED, IN_TOAST)).toBeInTheDocument()
    expect(reload).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }))
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('says nothing more in a tab whose reload waits for a form', async () => {
    let answer: (isNewer: boolean) => void = () => undefined
    worker().isKept = true
    worker().hasNewer = () =>
      new Promise((resolve) => {
        answer = resolve
      })
    const view = await show(<Form />)
    act(() => void window.dispatchEvent(new Event('scroll')))
    await hear(NEXT)
    answer(true)
    // The form holds the reload back, and nothing holds the notice back, which would then be in the reload's way.
    await settle(1500)
    expect(reload).not.toHaveBeenCalled()
    expect(screen.queryByText(PAGE_UPDATED, IN_TOAST)).toBeNull()

    view.rerender(at('/'))
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce(), { timeout: 3000 })
  })

  it('is shown at once when it is asked for, whatever is open', async () => {
    worker().isKept = true
    worker().hasNewer = () => {
      window.dispatchEvent(new Event('scroll'))
      return true
    }
    const view = await show()
    const button = await screen.findByRole('button', { name: 'Reload' })
    view.rerender(at('/', <div role='dialog' />))
    await userEvent.click(button)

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

  describe('that the network has not answered for', () => {
    const see = (state: DocumentVisibilityState) => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
      act(() => void document.dispatchEvent(new Event('visibilitychange')))
    }
    const pass = async (milliseconds: number) => {
      await act(async () => await vi.advanceTimersByTimeAsync(milliseconds))
    }
    /** Real ports carry the words, whatever the clock says. */
    const asked = async (times: number) => {
      await vi.waitFor(() => expect(worker().was('RENEW')).toBe(times))
      await act(async () => await new Promise((resolve) => setImmediate(resolve)))
    }
    const HOUR = 60 * 60 * 1000

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
      worker().isKept = true
      worker().hasNewer = () => 'unanswered'
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it('is asked for again after longer and longer, and taken once it answers', async () => {
      render(at('/'))
      await asked(1)
      await pass(1000)
      await asked(2)
      await pass(1000)
      await asked(2)
      worker().hasNewer = () => true
      await pass(1000)
      await asked(3)

      expect(reload).toHaveBeenCalledOnce()
    })

    it('is asked for no more than every five minutes in the end', async () => {
      render(at('/'))
      await asked(1)
      await pass(HOUR)
      const before = worker().was('RENEW')
      for (const more of [1, 2, 3]) {
        await pass(5 * 60 * 1000)
        await asked(before + more)
      }
    })

    it('is asked for again where the worker never answers, because the browser has stopped it', async () => {
      worker().hasNewer = () => (worker().was('RENEW') === 1 ? new Promise<boolean>(() => {}) : true)
      render(at('/'))
      await asked(1)
      await pass(29_000)
      // A slow network is not a silent worker.
      await asked(1)
      await pass(1000)
      await pass(1000)
      await asked(2)

      expect(reload).toHaveBeenCalledOnce()
    })

    it('is left alone while nobody sees it, and asked for as soon as somebody does', async () => {
      render(at('/'))
      await asked(1)
      see('hidden')
      await pass(HOUR)
      await asked(1)

      see('visible')
      await asked(2)
    })

    it('is not asked for when the network comes back while nobody sees it, and is once somebody does', async () => {
      worker().hasNewer = () => false
      render(at('/'))
      await asked(1)
      see('hidden')
      online(true)
      await pass(HOUR)
      await asked(1)

      see('visible')
      await asked(2)
    })

    it('is asked for when a page comes back that was put away, though no network was told of', async () => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
      render(at('/'))
      await pass(1000)
      await asked(0)
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
      act(() => void window.dispatchEvent(new Event('pageshow')))

      await asked(1)
    })

    it('is asked for once at a time, however often the network comes and goes', async () => {
      worker().hasNewer = () => new Promise<boolean>(() => {})
      render(at('/'))
      await asked(1)
      online(true)
      online(true)

      await asked(1)
    })

    it('is not asked for any more once there was an answer, whoever comes back', async () => {
      worker().hasNewer = () => false
      render(at('/'))
      await asked(1)
      see('hidden')
      see('visible')
      act(() => void window.dispatchEvent(new Event('pageshow')))
      await pass(HOUR)

      await asked(1)
    })

    it.each([
      ['the network has gone again', () => void vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)],
      ['the reader has gone to another page', (view: ReturnType<typeof render>) => view.rerender(at('/apps'))]
    ])('is not asked for any more once %s', async (_, leave) => {
      const view = render(at('/'))
      await asked(1)
      leave(view)
      await pass(HOUR)

      await asked(1)
    })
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
