import type * as React from 'react'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { homeOf } from '@altshelf/constants/stores'
import { DELTA, LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { GetButton, GetFlowProvider } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { Toaster } from '@/components/toaster'
import { openLink } from '@/lib/open-link'
import * as toaster from '@/lib/toaster'
import { getQueryClient } from '@/modules/hub/query-client'
import { storeNamedIn } from '@/modules/shell/store-cookie'
import { rememberStore } from '@/modules/shell/store-memory'
import { appTarget, type GetTarget, type ResolvedApp, type ResolvedSource } from '@/modules/storefront/get-links'
import { getEngine } from '@/modules/storefront/get-panel'
import { render, renderOnServer } from '../../helpers/render'

const refresh = vi.fn<() => void>()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))
vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

const PHONE = { width: 390, height: 844 }
const TABLET = { width: 1180, height: 820, hasTouch: true }
const DESKTOP = { width: 1440 }

const FEED = 'https://stix.example/apps.json'
const FILE = 'https://cdn.example/delta.ipa'
const ADD = `source?url=${encodeURIComponent(FEED)}`

const CARRIER = {
  slug: 'stix',
  name: 'STiX Apps',
  canonical: true,
  feedUrl: FEED,
  hasPalApp: false,
  hasOtherApp: true,
  kinds: ['ipa'],
  version: '1.7.1',
  downloadUrl: FILE,
  size: 41_943_040
}

const APP = {
  bundleId: 'com.rileytestut.Delta',
  name: 'Delta',
  labels: [],
  kinds: ['ipa'],
  screenshots: [],
  carriers: [CARRIER]
}

const RESOLVED: ResolvedApp = {
  kind: 'app',
  name: 'Delta',
  pagePath: '/apps/com.rileytestut.Delta',
  copies: [
    {
      slug: 'stix',
      sourceName: 'STiX Apps',
      canonical: true,
      feedUrl: FEED,
      downloadUrl: FILE,
      kinds: ['ipa'],
      hasPalApp: false,
      hasOtherApp: true
    }
  ]
}

const SOURCE: ResolvedSource = {
  kind: 'source',
  name: 'Quantum Source',
  pagePath: '/sources/quantum',
  feedUrl: FEED,
  hasPalApp: true,
  hasOtherApp: false,
  appCount: 10,
  trust: 'official'
}

const SOURCE_TARGET: GetTarget = { kind: 'source', slug: 'quantum', name: 'Quantum Source' }

/** How often the API was asked, by address. */
let asked: string[] = []

const server = setupServer(
  http.get('*/api/v1/apps/:bundleId', ({ request }) => {
    asked.push(new URL(request.url).pathname)
    return HttpResponse.json({ app: APP })
  })
)

const choose = (store: string): void => {
  document.cookie = `altshelf-store=${store}; path=/`
}

/** A row with its Get. The page's one flow is the helper's, as it is the layout's on a page. */
const row = (
  <Lockup
    listing={DELTA}
    size={56}
    href='/apps/com.rileytestut.Delta'
    labelWords={LABEL_WORDS}
    action={<GetButton target={appTarget(DELTA)} label='Get' />}
  />
)

const show = (ui: React.ReactNode = row) => render(ui)
const get = (name = 'Get Delta') => screen.getByRole('button', { name })
const sheet = (name = 'Get Delta') => screen.findByRole('dialog', { name })
/** Once it knows the app, and not while it is still asking. */
const loaded = (dialog: HTMLElement) => within(dialog).findByRole('radiogroup')

/** Another app comes to the front, or this page does. */
const turn = (state: DocumentVisibilityState) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  asked = []
  choose('all')
  stubScreen(PHONE)
})
afterEach(() => {
  server.resetHandlers()
  getQueryClient().clear()
  vi.mocked(openLink).mockClear()
  refresh.mockClear()
  vi.unstubAllGlobals()
})
afterAll(() => server.close())

describe('a row’s Get under every store', () => {
  it('opens one sheet titled with the app’s name, with the stores that can install it and no others', async () => {
    show()
    await userEvent.click(get())
    const dialog = await sheet()

    expect(dialog).toHaveAttribute('data-presentation', 'sheet')
    await loaded(dialog)
    expect(
      within(dialog)
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('aria-labelledby') !== null)
    ).toEqual([true, true, true, true])
    for (const name of ['AltStore Classic', 'SideStore', 'Feather', 'LiveContainer']) {
      expect(within(dialog).getByRole('radio', { name })).toBeInTheDocument()
    }
    expect(within(dialog).queryByRole('radio', { name: 'AltStore PAL' })).toBeNull()
    expect(dialog).toHaveTextContent('Version 1.7.1 · 42 MB')
    expect(dialog).toHaveTextContent('AltShelf never hosts apps. Delta comes straight from the STiX Apps source.')
  })

  it('is the server’s own button for good, so what a reader does before the page is ready is not lost', async () => {
    const container = document.createElement('div')
    document.body.append(container)
    container.innerHTML = renderOnServer(row)
    const button = container.querySelector('[data-slot="get-button"]')
    expect(button).toHaveAttribute('aria-haspopup', 'dialog')

    render(row, { container, hydrate: true })
    await userEvent.click(get())
    await sheet()

    expect(button).toBeInTheDocument()
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('stands each store’s icon in the middle of its row, and the Close in the middle of the head', async () => {
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)

    for (const media of dialog.querySelectorAll('[data-slot="item-media"]')) {
      expect(media).toHaveClass(
        'group-has-data-[slot=item-description]/item:self-center',
        'group-has-data-[slot=item-description]/item:translate-y-0'
      )
    }
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveClass('top-8.5', 'end-5')
  })

  it('opens the chosen store with the link that store reads', async () => {
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)

    expect(within(dialog).getByRole('link', { name: 'Open in AltStore Classic' })).toHaveAttribute(
      'href',
      `altstore-classic://${ADD}`
    )
    await userEvent.click(within(dialog).getByRole('radio', { name: 'Feather' }))
    const link = within(dialog).getByRole('link', { name: 'Open in Feather' })
    expect(link).toHaveAttribute('href', `feather://install/${FILE}`)

    await userEvent.click(link)
    expect(openLink).toHaveBeenCalledExactlyOnceWith(`feather://install/${FILE}`)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('remembers the choice unless the reader turns that off', async () => {
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)
    expect(within(dialog).getByRole('switch', { name: 'Remember my choice' })).toBeChecked()

    await userEvent.click(within(dialog).getByRole('radio', { name: 'SideStore' }))
    await userEvent.click(within(dialog).getByRole('link', { name: 'Open in SideStore' }))

    expect(storeNamedIn(document.cookie)).toBe('sidestore')
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('opens the store once and asks again next time with that turned off', async () => {
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)
    await userEvent.click(within(dialog).getByRole('switch', { name: 'Remember my choice' }))
    await userEvent.click(within(dialog).getByRole('link', { name: 'Open in AltStore Classic' }))

    expect(openLink).toHaveBeenCalledOnce()
    expect(storeNamedIn(document.cookie)).toBe('all')
    expect(refresh).not.toHaveBeenCalled()
  })

  it('is a popover beside its button on an iPad, with the same stores', async () => {
    stubScreen(TABLET)
    show()
    await userEvent.click(get())
    const dialog = await sheet()

    expect(dialog).toHaveAttribute('data-presentation', 'popover')
    await loaded(dialog)
    expect(within(dialog).getAllByRole('radio')).toHaveLength(4)
  })

  it('has its name while it loads, and asks once however often it is opened', async () => {
    server.use(
      http.get('*/api/v1/apps/:bundleId', async ({ request }) => {
        asked.push(new URL(request.url).pathname)
        await delay(80)
        return HttpResponse.json({ app: APP })
      })
    )
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    expect(within(dialog).queryByRole('radiogroup')).toBeNull()
    await loaded(dialog)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await userEvent.click(get())
    await loaded(await sheet())

    expect(asked).toEqual(['/api/v1/apps/com.rileytestut.Delta'])
  })

  it('says so when it cannot find out, and tries again', async () => {
    server.use(http.get('*/api/v1/apps/:bundleId', () => HttpResponse.json({}, { status: 503 }), { once: true }))
    server.use(http.get('*/api/v1/apps/:bundleId', () => HttpResponse.json({}, { status: 503 }), { once: true }))
    show()
    await userEvent.click(get())
    const dialog = await sheet()

    const again = await within(dialog).findByRole('button', { name: 'Try again' })
    expect(dialog).toHaveTextContent('Couldn’t load this. Check your connection.')
    await userEvent.click(again)
    await loaded(dialog)
  })

  it('takes the copy of the source whose page the row is on', async () => {
    const other = {
      ...CARRIER,
      slug: 'other',
      name: 'Other',
      canonical: false,
      feedUrl: 'https://other.example/a.json'
    }
    server.use(
      http.get('*/api/v1/apps/:bundleId', () => HttpResponse.json({ app: { ...APP, carriers: [CARRIER, other] } }))
    )
    show(<GetButton target={appTarget(DELTA, 'other')} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)

    expect(within(dialog).getByRole('link', { name: 'Open in AltStore Classic' })).toHaveAttribute(
      'href',
      `altstore-classic://source?url=${encodeURIComponent('https://other.example/a.json')}`
    )
    expect(dialog).toHaveTextContent('straight from the Other source.')
  })
})

describe('before the panel has come', () => {
  const words = {
    title: () => 'Get Delta',
    offline: (name: string) => name,
    failed: 'Couldn’t load this. Check your connection.',
    opening: () => ({ title: '', question: '', help: '', home: '' })
  }
  const button = <GetButton target={appTarget(DELTA)} resolved={RESOLVED} label='Get' />

  it('opens it once it is there, by the press that asked for it', async () => {
    let bring: () => void = () => undefined
    const engine = async () => {
      await new Promise<void>((resolve) => {
        bring = resolve
      })
      return getEngine
    }
    show(
      <GetFlowProvider words={words} engine={engine}>
        {button}
      </GetFlowProvider>
    )
    await userEvent.click(get())
    expect(screen.queryByRole('dialog')).toBeNull()

    act(() => bring())
    const dialog = await sheet()
    await loaded(dialog)
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement))
  })

  it.each(['all', 'classic'])(
    'says so where it cannot come, and leaves the Get to be pressed again: %s',
    async (store) => {
      choose(store)
      const engine = vi.fn(async () => await Promise.reject(new Error('offline')))
      show(
        <>
          <GetFlowProvider words={words} engine={engine}>
            {button}
          </GetFlowProvider>
          <Toaster label='Notifications' closeLabel='Close' />
        </>
      )
      await userEvent.click(get())

      expect(await screen.findByText(words.failed)).toBeInTheDocument()
      expect(get()).not.toHaveAttribute('aria-expanded', 'true')
      expect(openLink).not.toHaveBeenCalled()
      const asked = engine.mock.calls.length
      await userEvent.click(get())
      expect(engine.mock.calls.length).toBeGreaterThan(asked)
    }
  )
})

describe('a Get with a store chosen', () => {
  it('goes straight to the store, and is a plain button', async () => {
    choose('sidestore')
    show()
    expect(get()).not.toHaveAttribute('aria-haspopup')
    await userEvent.click(get())

    await waitFor(() => expect(openLink).toHaveBeenCalledExactlyOnceWith(`sidestore://${ADD}`))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('asks nobody where the page already knows the app', async () => {
    choose('livecontainer')
    show(<GetButton target={appTarget(DELTA)} resolved={RESOLVED} label='Get' />)
    await userEvent.click(get())

    expect(openLink).toHaveBeenCalledExactlyOnceWith(`livecontainer://install?url=${encodeURIComponent(FILE)}`)
    expect(asked).toEqual([])
  })

  it('opens its panel to say so when it cannot find out', async () => {
    choose('classic')
    server.use(http.get('*/api/v1/apps/:bundleId', () => HttpResponse.json({}, { status: 503 })))
    show()
    await userEvent.click(get())

    expect(await within(await sheet()).findByRole('button', { name: 'Try again' })).toBeVisible()
    expect(openLink).not.toHaveBeenCalled()
  })
})

describe('a store that cannot install it', () => {
  // An archive over http, which Feather refuses. The row's kinds say that it could.
  const overHttp = { ...CARRIER, downloadUrl: 'http://cdn.example/delta.ipa' }
  const refused = 'Delta can’t be installed with Feather. Pick another installer below.'

  beforeEach(() => {
    server.use(http.get('*/api/v1/apps/:bundleId', () => HttpResponse.json({ app: { ...APP, carriers: [overHttp] } })))
  })

  it('opens the panel to say so, with the stores that can, and never a dead link', async () => {
    choose('feather')
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)

    expect(dialog).toHaveTextContent(refused)
    // A listener hears why there is a panel before what is in it.
    expect(dialog).toHaveAccessibleDescription(`Version 1.7.1 · 42 MB ${refused}`)
    expect(openLink).not.toHaveBeenCalled()
    expect(within(dialog).queryByRole('radio', { name: 'Feather' })).toBeNull()
    // Their own store stays theirs: this is one app.
    expect(within(dialog).getByRole('switch', { name: 'Remember my choice' })).not.toBeChecked()
    await userEvent.click(within(dialog).getByRole('link', { name: 'Open in AltStore Classic' }))
    expect(openLink).toHaveBeenCalledExactlyOnceWith(`altstore-classic://${ADD}`)
    expect(storeNamedIn(document.cookie)).toBe('feather')
  })

  it('says so as soon as the store becomes such a one while the panel is open', async () => {
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)
    expect(dialog).not.toHaveTextContent('can’t be installed')

    // There before its words, or they are not read out.
    const region = within(dialog).getByRole('status')
    expect(region).toBeEmptyDOMElement()
    act(() => rememberStore('feather'))
    await waitFor(() => expect(region).toHaveTextContent(refused))
    act(() => rememberStore('sidestore'))
    await waitFor(() => expect(dialog).not.toHaveTextContent('can’t be installed'))
    expect(within(dialog).getByRole('radio', { name: 'SideStore' })).toBeChecked()
  })

  it.each(['pal', 'all'])('has no Get on a row it cannot install: %s', (store) => {
    choose(store)
    show(<GetButton target={{ ...appTarget(DELTA), kinds: store === 'all' ? [] : ['ipa'] }} label='Get' />)

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('has no axe violations', async () => {
    choose('feather')
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)

    expect((await axe(dialog)).violations).toEqual([])
  })
})

describe('Opening a store', () => {
  const page = (
    <>
      <GetButton target={appTarget(DELTA)} resolved={RESOLVED} label='Get' />
      <Toaster label='Notifications' closeLabel='Close' />
    </>
  )
  const toast = () => screen.findByText('Opening SideStore…')

  beforeEach(() => choose('sidestore'))
  afterEach(() => {
    vi.useRealTimers()
    turn('hidden')
    vi.restoreAllMocks()
  })

  it('says which, and how to get it where nothing opened', async () => {
    show(page)
    await userEvent.click(get())
    await toast()

    // The first two are read out. The action is not, so what it answers has to be among them.
    expect(screen.getByText('Didn’t open?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Get SideStore' })).toHaveAttribute('href', homeOf('sidestore'))
    expect(openLink).toHaveBeenCalledOnce()
  })

  it('stays for as long as the page does, and goes with it', async () => {
    show(page)
    await userEvent.click(get())
    await toast()
    vi.useFakeTimers()
    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    vi.useRealTimers()

    const link = screen.getByRole('link', { name: 'Get SideStore' })
    link.focus()
    expect(link).toHaveFocus()

    turn('hidden')
    await waitFor(() => expect(screen.queryByText('Opening SideStore…')).toBeNull())
  })

  it('goes when the reader sends it away', async () => {
    show(page)
    await userEvent.click(get())
    await toast()
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    await waitFor(() => expect(screen.queryByText('Opening SideStore…')).toBeNull())
  })

  it('says nothing where the store had opened before the toasts came', async () => {
    let bring: () => void = () => undefined
    const held = new Promise<void>((resolve) => {
      bring = resolve
    })
    const real = toaster.loadToast
    const late = vi.spyOn(toaster, 'loadToast').mockImplementation(async () => {
      await held
      return await real()
    })
    show(page)
    await userEvent.click(get())
    await waitFor(() => expect(openLink).toHaveBeenCalledOnce())
    expect(late).toHaveBeenCalled()

    turn('hidden')
    turn('visible')
    await act(async () => {
      bring()
      await new Promise((resolve) => setTimeout(resolve, 300))
    })

    expect(screen.queryByText('Opening SideStore…')).toBeNull()
  })

  it('opens the store all the same where the toasts cannot come', async () => {
    vi.spyOn(toaster, 'loadToast').mockRejectedValue(new Error('offline'))
    show(page)
    await userEvent.click(get())

    await waitFor(() => expect(openLink).toHaveBeenCalledOnce())
  })

  it('turns in the pill until the page is hidden', async () => {
    show(page)
    expect(get()).not.toHaveAttribute('aria-busy', 'true')
    await userEvent.click(get())
    await toast()

    expect(get()).toHaveAttribute('aria-busy', 'true')
    expect(get().querySelector('[data-slot="spinner"]')).not.toBeNull()
    expect(get()).toHaveAccessibleName('Get Delta')
    turn('hidden')
    expect(get()).not.toHaveAttribute('aria-busy', 'true')
    expect(get().querySelector('[data-slot="spinner"]')).toBeNull()
  })

  it('turns for four seconds at most', async () => {
    show(page)
    // The engine is here after the first press, so that the second is timed from its start.
    await userEvent.click(get())
    await toast()
    turn('hidden')
    turn('visible')

    vi.useFakeTimers()
    fireEvent.click(get())
    act(() => {
      vi.advanceTimersByTime(3900)
    })
    expect(get()).toHaveAttribute('aria-busy', 'true')
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(get()).not.toHaveAttribute('aria-busy', 'true')
  })

  it('says so for a store that was picked in the panel too', async () => {
    choose('all')
    show(page)
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)
    await userEvent.click(within(dialog).getByRole('radio', { name: 'SideStore' }))
    await userEvent.click(within(dialog).getByRole('link', { name: 'Open in SideStore' }))

    await toast()
  })
})

/** A row knows nothing of its app until the API has answered, and a reader does not wait for that. */
describe('a press that waits for its answer', () => {
  const OTHER = 'org.other.app'
  const other = { ...appTarget(DELTA), bundleId: OTHER, name: 'Other' }
  const otherFeed = 'https://other.example/apps.json'
  /** Answers one app, once the test says so. */
  let answer: Map<string, () => void>

  beforeEach(() => {
    choose('sidestore')
    answer = new Map()
    server.use(
      http.get('*/api/v1/apps/:bundleId', async ({ params }) => {
        const id = String(params['bundleId'])
        await new Promise<void>((resolve) => {
          answer.set(id, resolve)
        })
        const feedUrl = id === OTHER ? otherFeed : FEED
        return HttpResponse.json({ app: { ...APP, bundleId: id, carriers: [{ ...CARRIER, feedUrl }] } })
      })
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const asks = async (id: string = APP.bundleId) => await waitFor(() => expect(answer.has(id)).toBe(true))
  const answers = async (id: string = APP.bundleId) =>
    await act(async () => {
      answer.get(id)?.()
      await new Promise((resolve) => setTimeout(resolve, 60))
    })
  const isTurning = (button: HTMLElement) =>
    button.getAttribute('aria-busy') === 'true' && button.querySelector('[data-slot="spinner"]') !== null

  it('turns from the press, and is one press however often it is pressed', async () => {
    show()
    await userEvent.click(get())
    expect(isTurning(get())).toBe(true)
    await asks()
    await userEvent.click(get())
    await userEvent.click(get())
    await answers()

    expect(openLink).toHaveBeenCalledExactlyOnceWith(`sidestore://${ADD}`)
    // Still turning: the store is on its way.
    expect(isTurning(get())).toBe(true)
    await userEvent.click(get())
    expect(openLink).toHaveBeenCalledOnce()
  })

  it('goes on turning for as long as the answer takes', async () => {
    show()
    await userEvent.click(get())
    await asks()
    await new Promise((resolve) => setTimeout(resolve, 4300))

    expect(isTurning(get())).toBe(true)
  }, 10_000)

  it('gives way to a press on another app, which alone is opened', async () => {
    show(
      <>
        <GetButton target={appTarget(DELTA)} label='Get' />
        <GetButton target={other} label='Get' />
      </>
    )
    await userEvent.click(get())
    await asks()
    await userEvent.click(get('Get Other'))
    expect(isTurning(get())).toBe(false)
    expect(isTurning(get('Get Other'))).toBe(true)
    await asks(OTHER)
    await answers(OTHER)
    await answers()

    expect(openLink).toHaveBeenCalledExactlyOnceWith(`sidestore://source?url=${encodeURIComponent(otherFeed)}`)
  })

  it('is taken back by going to another page', async () => {
    const view = show()
    await userEvent.click(get())
    await asks()
    view.rerender(<p>Another page</p>)
    await answers()

    expect(openLink).not.toHaveBeenCalled()
  })

  it('is taken back by choosing another store', async () => {
    show()
    await userEvent.click(get())
    await asks()
    act(() => rememberStore('classic'))
    expect(isTurning(get())).toBe(false)
    await answers()

    expect(openLink).not.toHaveBeenCalled()
  })

  it('is taken back by leaving for another app', async () => {
    show()
    await userEvent.click(get())
    await asks()
    turn('hidden')
    turn('visible')
    expect(isTurning(get())).toBe(false)
    await answers()

    expect(openLink).not.toHaveBeenCalled()
  })

  it('is taken back by a panel that opens on another app', async () => {
    // Its row says that SideStore takes it. Its copy says otherwise, so once pressed it opens the panel by itself.
    const refused: ResolvedApp = {
      ...RESOLVED,
      name: 'Other',
      copies: [{ ...RESOLVED.copies[0]!, kinds: ['pal'], hasPalApp: true, hasOtherApp: false }]
    }
    show(
      <>
        <GetButton target={appTarget(DELTA)} label='Get' />
        <GetButton target={other} resolved={refused} label='Get' />
      </>
    )
    await userEvent.click(get('Get Other'))
    await userEvent.click(within(await sheet('Get Other')).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    await userEvent.click(get())
    await asks()
    await userEvent.click(get('Get Other'))
    await sheet('Get Other')
    await answers()

    expect(openLink).not.toHaveBeenCalled()
  })

  it('gives up on an answer after ten seconds, once, and can be pressed again', async () => {
    const limit = new AbortController()
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(limit.signal)
    show()
    await userEvent.click(get())
    await asks()
    expect(timeout).toHaveBeenCalledExactlyOnceWith(10_000)
    act(() => limit.abort(new DOMException('too long', 'TimeoutError')))

    const dialog = await sheet()
    await within(dialog).findByRole('button', { name: 'Try again' })
    // A reader has waited long enough: neither the press nor the panel asks a second time by itself.
    expect(timeout).toHaveBeenCalledOnce()
    expect(isTurning(screen.getByRole('button', { name: 'Get Delta', hidden: true }))).toBe(false)
    expect(openLink).not.toHaveBeenCalled()

    timeout.mockRestore()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    answer.clear()
    await userEvent.click(get())
    await asks()
    await answers()
    // As after any failed request: the pill asks again, and the panel has what it found.
    await loaded(await sheet())
  })

  it('stops turning where the answer does not come, and opens the panel to try again', async () => {
    server.use(http.get('*/api/v1/apps/:bundleId', () => HttpResponse.error()))
    show()
    await userEvent.click(get())
    await sheet()

    expect(openLink).not.toHaveBeenCalled()
    expect(isTurning(screen.getByRole('button', { name: 'Get Delta', hidden: true }))).toBe(false)
  })
})

describe('without a connection', () => {
  const OFFLINE = 'Get Delta, unavailable while offline'

  const connect = (online: boolean) => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
    act(() => {
      window.dispatchEvent(new Event(online ? 'online' : 'offline'))
    })
  }

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(['all', 'sidestore'])(
    'says why in its name, stays in the tab order, and opens and asks nothing: %s',
    async (store) => {
      choose(store)
      show()
      const button = get()
      connect(false)

      expect(button).toHaveAccessibleName(OFFLINE)
      expect(button).toHaveAttribute('aria-disabled', 'true')
      expect(button).not.toHaveAttribute('disabled')
      act(() => button.focus())
      expect(button).toHaveFocus()
      await userEvent.click(button)
      await userEvent.keyboard('{Enter}')

      expect(screen.queryByRole('dialog')).toBeNull()
      expect(openLink).not.toHaveBeenCalled()
      expect(asked).toEqual([])
    }
  )

  it('is itself again once the network is back, on the same button', async () => {
    show()
    const button = get()
    connect(false)
    connect(true)

    expect(button).toHaveAccessibleName('Get Delta')
    expect(button).not.toHaveAttribute('aria-disabled')
    await userEvent.click(button)
    await loaded(await sheet())
  })

  it('says it of an Add too, and of a button with a name of its own', () => {
    show(
      <>
        <GetButton target={SOURCE_TARGET} label='Add' />
        <GetButton target={SOURCE_TARGET} label='Add this source anyway' name='Add this source anyway' />
      </>
    )
    connect(false)

    expect(get('Add Quantum Source, unavailable while offline')).toBeInTheDocument()
    expect(get('Add this source anyway, unavailable while offline')).toBeInTheDocument()
  })

  it('takes back a press that is waiting for its answer', async () => {
    choose('sidestore')
    let answer: () => void = () => undefined
    server.use(
      http.get('*/api/v1/apps/:bundleId', async () => {
        await new Promise<void>((resolve) => {
          answer = resolve
        })
        return HttpResponse.json({ app: APP })
      })
    )
    show()
    const button = get()
    await userEvent.click(button)
    await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'))
    connect(false)
    expect(button).not.toHaveAttribute('aria-busy', 'true')
    connect(true)
    await act(async () => {
      answer()
      await new Promise((resolve) => setTimeout(resolve, 60))
    })

    expect(openLink).not.toHaveBeenCalled()
  })

  it('leaves an open panel open, with what it knows', async () => {
    show()
    await userEvent.click(get())
    const dialog = await sheet()
    await loaded(dialog)
    connect(false)

    expect(dialog).toBeInTheDocument()
    expect(within(dialog).getAllByRole('radio')).toHaveLength(4)
  })

  it('has no axe violations', async () => {
    const view = show()
    connect(false)
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('Add, for a source', () => {
  it('lists the stores that take the source, with what adding does', async () => {
    show(<GetButton target={SOURCE_TARGET} resolved={SOURCE} label='Add' />)
    await userEvent.click(get('Add Quantum Source'))
    const dialog = await sheet('Add Quantum Source')
    await loaded(dialog)

    // AltStore Classic, SideStore and Feather refuse a source with an app from the marketplace in it.
    expect(within(dialog).getByRole('radio', { name: 'AltStore PAL' })).toBeInTheDocument()
    expect(within(dialog).getByRole('radio', { name: 'LiveContainer' })).toBeInTheDocument()
    expect(within(dialog).getAllByRole('radio')).toHaveLength(2)
    expect(dialog).toHaveTextContent('Official · 10 apps')
    expect(within(dialog).getByRole('link', { name: 'Open in AltStore PAL' })).toHaveAttribute(
      'href',
      `altstore-pal://${ADD}`
    )
    expect(dialog).toHaveTextContent('AltShelf never hosts apps. Everything in it comes straight from the source.')
  })

  it('leaves PAL out of a source with an app that has no marketplace identifier', async () => {
    show(<GetButton target={SOURCE_TARGET} resolved={{ ...SOURCE, hasPalApp: false, hasOtherApp: true }} label='Add' />)
    await userEvent.click(get('Add Quantum Source'))
    const dialog = await sheet('Add Quantum Source')
    await loaded(dialog)

    expect(within(dialog).queryByRole('radio', { name: 'AltStore PAL' })).toBeNull()
    expect(within(dialog).getAllByRole('radio')).toHaveLength(4)
  })

  it('opens with the stores that take the source, and why, when the reader’s store would refuse it', async () => {
    choose('classic')
    show(<GetButton target={SOURCE_TARGET} resolved={SOURCE} label='Add' />)
    await userEvent.click(get('Add Quantum Source'))
    const dialog = await sheet('Add Quantum Source')
    await loaded(dialog)

    expect(openLink).not.toHaveBeenCalled()
    expect(dialog).toHaveTextContent('can’t be installed with AltStore Classic. Pick another installer below.')
    expect(within(dialog).getAllByRole('radio')).toHaveLength(2)
  })

  it('says so, and points at nothing, when every store refuses the source an app is in', async () => {
    choose('pal')
    const refused: ResolvedApp = {
      ...RESOLVED,
      copies: [{ ...RESOLVED.copies[0]!, kinds: ['pal'], hasPalApp: true, hasOtherApp: true }]
    }
    show(<GetButton target={{ ...appTarget(DELTA), kinds: ['pal'] }} resolved={refused} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet()

    expect(await within(dialog).findByText('No store can install this app from its source')).toBeInTheDocument()
    expect(dialog).not.toHaveTextContent('Pick another installer below')
    expect(within(dialog).queryByRole('radio')).toBeNull()
  })

  it('leaves the picture of a mature source out, for its initial', async () => {
    const pictured = { ...SOURCE, iconUrl: 'https://cdn.example/quantum.png' }
    const view = show(<GetButton target={SOURCE_TARGET} resolved={pictured} label='Add' />)
    await userEvent.click(get('Add Quantum Source'))
    const picture = () => document.querySelector('[role="dialog"] [data-slot="get-head-icon"] img')
    await loaded(await sheet('Add Quantum Source'))
    expect(picture()).not.toBeNull()
    view.unmount()

    show(<GetButton target={SOURCE_TARGET} resolved={{ ...pictured, sensitive: true }} label='Add' />)
    await userEvent.click(get('Add Quantum Source'))
    await loaded(await sheet('Add Quantum Source'))
    expect(picture()).toBeNull()
    expect(document.querySelector('[role="dialog"] [data-slot="get-head-icon"]')).toHaveTextContent('Q')
  })

  it('leaves it out where the panel asks for the source itself, as from a row', async () => {
    const { kind, pagePath, ...rest } = SOURCE
    const answer = { ...rest, slug: 'quantum', flags: [], health: 'healthy', apps: [] }
    server.use(
      http.get('*/api/v1/sources/quantum', () =>
        HttpResponse.json({ source: { ...answer, iconUrl: 'https://cdn.example/quantum.png', sensitive: true } })
      )
    )
    show(<GetButton target={SOURCE_TARGET} label='Add' />)
    await userEvent.click(get('Add Quantum Source'))
    await loaded(await sheet('Add Quantum Source'))

    expect(document.querySelector('[role="dialog"] [data-slot="get-head-icon"] img')).toBeNull()
    expect(document.querySelector('[role="dialog"] [data-slot="get-head-icon"]')).toHaveTextContent('Q')
  })
})

describe('on a desktop', () => {
  it('opens a popover with no store rows, whatever the store', async () => {
    stubScreen(DESKTOP)
    choose('classic')
    show(<GetButton target={appTarget(DELTA)} resolved={RESOLVED} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet('Get Delta on your iPhone')

    expect(dialog).toHaveAttribute('data-presentation', 'popover')
    expect(await within(dialog).findByRole('button', { name: /Copy link/ })).toBeVisible()
    expect(within(dialog).queryByRole('radio')).toBeNull()
    expect(within(dialog).queryByRole('switch')).toBeNull()
    expect(openLink).not.toHaveBeenCalled()
  })

  it('keeps its panel when the window is made as narrow as an iPad, with a store chosen', async () => {
    const turnInto = stubScreen(DESKTOP)
    choose('classic')
    show(<GetButton target={appTarget(DELTA)} resolved={RESOLVED} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet('Get Delta on your iPhone')
    await within(dialog).findByRole('button', { name: /Copy link/ })

    act(() => turnInto({ width: 900 }))
    await new Promise((resolve) => setTimeout(resolve, 400))

    // On that screen a Get goes straight to its store, and is no trigger: the panel would close with it.
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAccessibleName('Get Delta on your iPhone')
    expect(within(dialog).getByRole('button', { name: /Copy link/ })).toBeVisible()
  })

  it('has the code of the app’s page to scan, drawn by the server', async () => {
    stubScreen(DESKTOP)
    show(<GetButton target={appTarget(DELTA)} resolved={RESOLVED} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet('Get Delta on your iPhone')
    await within(dialog).findByText('Scan with your iPhone camera')
    const code = dialog.querySelector('[data-slot="get-code"]')

    expect(code).toHaveAttribute('src', `/api/qr?path=${encodeURIComponent('/apps/com.rileytestut.Delta')}`)
    // The words beside it say what it is.
    expect(code).toHaveAttribute('alt', '')
    expect(dialog).toHaveTextContent('It opens Delta on AltShelf, ready to Get with the installer you use.')
    expect(dialog).toHaveTextContent('AltShelf never hosts apps. Delta comes straight from the STiX Apps source.')
  })

  it('names the store where only one takes the app, and offers no file of a PAL app', async () => {
    stubScreen(DESKTOP)
    const pal: ResolvedApp = {
      ...RESOLVED,
      copies: [{ ...RESOLVED.copies[0]!, kinds: ['pal'], hasPalApp: true, hasOtherApp: false }]
    }
    show(<GetButton target={{ ...appTarget(DELTA), kinds: ['pal'] }} resolved={pal} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet('Get Delta on your iPhone')

    await waitFor(() => expect(dialog).toHaveTextContent('ready to Get with AltStore PAL.'))
    expect(within(dialog).queryByRole('link')).toBeNull()
  })

  it('links the publisher’s own file for a computer to install with', async () => {
    stubScreen(DESKTOP)
    const sized: ResolvedApp = { ...RESOLVED, copies: [{ ...RESOLVED.copies[0]!, size: 207_000_000 }] }
    show(<GetButton target={appTarget(DELTA)} resolved={sized} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet('Get Delta on your iPhone')
    const file = await within(dialog).findByRole('link', { name: /Download the app file/ })
    expect(file).toHaveAttribute('rel', 'noopener noreferrer')

    expect(file).toHaveAttribute('href', FILE)
    expect(file).toHaveTextContent('For AltServer or Sideloadly · 207 MB')
  })

  it('offers no file that is not https', async () => {
    stubScreen(DESKTOP)
    const plain: ResolvedApp = {
      ...RESOLVED,
      copies: [{ ...RESOLVED.copies[0]!, downloadUrl: 'http://a.example/a.ipa' }]
    }
    show(<GetButton target={appTarget(DELTA)} resolved={plain} label='Get' />)
    await userEvent.click(get())
    const dialog = await sheet('Get Delta on your iPhone')

    await within(dialog).findByRole('button', { name: /Copy link/ })
    expect(within(dialog).queryByRole('link')).toBeNull()
  })

  it('has a source’s page to scan, ready to Add, and no file', async () => {
    stubScreen(DESKTOP)
    show(<GetButton target={SOURCE_TARGET} resolved={SOURCE} label='Add' />)
    await userEvent.click(get('Add Quantum Source'))
    const dialog = await sheet('Add Quantum Source')

    await waitFor(() =>
      expect(dialog).toHaveTextContent('It opens Quantum Source on AltShelf, ready to Add to the installer you use.')
    )
    expect(dialog.querySelector('[data-slot="get-code"]')).toHaveAttribute(
      'src',
      `/api/qr?path=${encodeURIComponent('/sources/quantum')}`
    )
    expect(within(dialog).queryByRole('link')).toBeNull()
  })

  it('copies the address of the app’s page here', async () => {
    stubScreen(DESKTOP)
    const user = userEvent.setup()
    show(<GetButton target={appTarget(DELTA)} resolved={RESOLVED} label='Get' />)
    await user.click(get())
    const dialog = await sheet('Get Delta on your iPhone')
    await user.click(await within(dialog).findByRole('button', { name: /Copy link/ }))

    expect(await navigator.clipboard.readText()).toBe('https://altshelf.app/apps/com.rileytestut.Delta')
  })
})

describe('its markup', () => {
  it('stands beside the row’s link, and has no button inside a link', () => {
    const view = show()
    const link = screen.getByRole('link')

    expect(within(link).queryByRole('button')).toBeNull()
    expect(view.container.querySelector('a button, button a')).toBeNull()
    expect(link.parentElement).toContainElement(get())
  })

  it.each([
    ['a phone', PHONE, 'Get Delta'],
    ['an iPad', TABLET, 'Get Delta'],
    ['a desktop', DESKTOP, 'Get Delta on your iPhone']
  ])('has no axe violations on %s', async (_name, device, title) => {
    stubScreen(device)
    show()
    await userEvent.click(get())
    const dialog = await sheet(title)
    await within(dialog).findByText(/AltShelf never hosts apps/)

    expect((await axe(dialog)).violations).toEqual([])
  })
})
