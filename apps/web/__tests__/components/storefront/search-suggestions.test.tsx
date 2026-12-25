import { renderToString } from 'react-dom/server'
import { InternetAntenna02Icon, Wrench01Icon } from '@hugeicons/core-free-icons'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, DELTA_BETA, LABEL_WORDS, STIX } from '@altshelf/constants/test-support/catalog'
import { SearchField } from '@/components/storefront/search-field'
import type { SearchResponse } from '@/lib/api/search-schema'
import { toApiListing, toApiSource } from '@/lib/api/views'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

const push = vi.fn()

vi.mock('@/i18n/navigation', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/i18n/navigation')>()
  return { ...original, useRouter: () => ({ push, prefetch: vi.fn(), refresh: vi.fn() }) }
})

const answer = (over: Partial<SearchResponse> = {}): SearchResponse => ({
  results: [toApiListing(DELTA)],
  total: 1,
  nextOffset: null,
  loose: false,
  sources: [toApiSource(STIX)],
  sourcesTotal: 1,
  ...over
})

const asked: string[] = []
let body = answer()

const server = setupServer(
  http.get('/api/v1/search', (info) => {
    asked.push(new URL(info.request.url).search)
    return HttpResponse.json(body)
  })
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  stubMatchMediaAtWidth(1440)
  asked.length = 0
  body = answer()
})
afterEach(() => {
  vi.restoreAllMocks()
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

const SUGGESTIONS = {
  words: {
    label: 'Suggestions',
    recent: 'Recent',
    category: 'Categories',
    topHits: 'Top hits',
    sources: 'Sources',
    closest: 'Closest matches',
    nothing: (query: string) => `Nothing for “${query}”`,
    unreachable: 'The search couldn’t be reached',
    offline: 'You’re offline',
    retry: 'Try again',
    labels: LABEL_WORDS,
    count: (count: number) => `${count} suggestions`
  },
  categories: [
    { href: '/categories/utilities', label: 'Utilities', icon: Wrench01Icon },
    { href: '/games', label: 'Games & Emulators', icon: InternetAntenna02Icon }
  ]
}

const field = (
  <SearchField
    label='Search apps'
    placeholder='Search'
    action='/apps'
    surface='plain'
    remembers
    suggestions={SUGGESTIONS}
  />
)

const write = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!

/** One key, as the browser tells of it: the letter is in the field, and then the event. No `act`, which would commit. */
const press = (input: HTMLInputElement) => {
  write.call(input, `${input.value}x`)
  input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'x' }))
}

const plain = () => screen.getByRole('searchbox', { name: 'Search apps' })
const loaded = () => screen.findByRole('combobox', { name: 'Search apps' })
const remember = (...queries: string[]) => localStorage.setItem('recent-searches', JSON.stringify(queries.join('\n')))
const options = (group: string) =>
  within(screen.getByRole('group', { name: group }))
    .getAllByRole('option')
    .map((option) => [option.querySelector('[data-slot="suggestion-name"]')?.textContent, option.getAttribute('href')])

async function type(words: string) {
  const user = userEvent.setup()
  await user.click(plain())
  await user.type(await loaded(), words)
  return user
}

describe('search suggestions', () => {
  it('shows recent searches, matching categories and top hits from /api/v1/search', async () => {
    remember('emulator', 'delta')
    render(field)
    await type('emu')

    await screen.findByRole('group', { name: 'Top hits' })
    expect(options('Recent')).toEqual([['emulator', '/apps?q=emulator']])
    expect(options('Categories')).toEqual([['Games & Emulators', '/games']])
    expect(options('Top hits')).toEqual([[DELTA.app.name, `/apps/${DELTA.app.bundleId}`]])
    expect(options('Sources')).toEqual([[STIX.name, `/sources/${STIX.slug}`]])
    expect(new URLSearchParams(asked.at(-1)).get('q')).toBe('emu')
  })

  it('opens on the recent searches before a word is typed, and asks nobody anything', async () => {
    remember('emulator', 'delta')
    render(field)
    await userEvent.click(plain())

    await screen.findByRole('group', { name: 'Recent' })
    expect(options('Recent')).toEqual([
      ['emulator', '/apps?q=emulator'],
      ['delta', '/apps?q=delta']
    ])
    expect(asked).toEqual([])
  })

  it('opens nothing where there is nothing to show yet', async () => {
    render(field)
    await userEvent.click(plain())
    await loaded()

    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('Enter submits the GET form to the results page', async () => {
    const sent = vi.fn((event: Event) => event.preventDefault())
    render(field)
    const form = screen.getByRole('search', { name: 'Search apps' })
    form.addEventListener('submit', sent)
    const user = await type('emu')
    await screen.findByRole('group', { name: 'Top hits' })
    await user.keyboard('{Enter}')

    expect(sent).toHaveBeenCalledOnce()
    expect(form).toHaveAttribute('action', '/apps')
    expect(form).toHaveAttribute('method', 'get')
    expect([...new FormData(form as HTMLFormElement)]).toEqual([['q', 'emu']])
    expect(JSON.parse(localStorage.getItem('recent-searches')!)).toBe('emu')
  })

  it('follows the suggestion the arrows reach, keeps the words and sends no search', async () => {
    const sent = vi.fn()
    const followed = vi.fn((event: Event) => event.preventDefault())
    render(field)
    screen.getByRole('search').addEventListener('submit', sent)
    const user = await type('del')
    const hit = await screen.findByRole('option', { name: new RegExp(DELTA.app.name) })
    hit.addEventListener('click', followed)
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(hit).toHaveAttribute('data-highlighted'))
    await user.keyboard('{Enter}')

    expect(followed).toHaveBeenCalledOnce()
    expect(sent).not.toHaveBeenCalled()
    expect(await loaded()).toHaveValue('del')
  })

  it('works as a plain form without JavaScript', () => {
    const host = document.createElement('div')
    host.innerHTML = renderToString(field)

    const form = host.querySelector('form')!
    expect(form).toHaveAttribute('method', 'get')
    expect(form).toHaveAttribute('action', '/apps')
    expect(form.querySelectorAll('input')).toHaveLength(1)
    expect(form.querySelector('input')).toHaveAttribute('name', 'q')
    expect(form.querySelector('[role="combobox"]')).toBeNull()
  })

  it('stays the plain form until the field is used', () => {
    render(field)

    expect(plain()).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).toBeNull()
  })

  it('loses nothing that was typed before it arrived: the words, the caret and the focus', async () => {
    render(field)
    const before = plain() as HTMLInputElement
    act(() => before.focus())
    fireEvent.change(before, { target: { value: 'delta' } })
    before.setSelectionRange(2, 4)

    const after = (await loaded()) as HTMLInputElement
    expect(after).toHaveValue('delta')
    expect(after).toHaveFocus()
    expect([after.selectionStart, after.selectionEnd]).toEqual([2, 4])
    expect(before).not.toBeInTheDocument()
    // One field in the form, or the search would be sent twice.
    expect(screen.getByRole('search').querySelectorAll('input')).toHaveLength(1)
    // And it suggests for those words without another keystroke.
    await screen.findByRole('group', { name: 'Top hits' })
    expect(new URLSearchParams(asked.at(-1)).get('q')).toBe('delta')
  })

  it('loses no letter typed in the moment it takes the field’s place', async () => {
    render(field)
    const form = screen.getByRole('search')
    const input = () => form.querySelector('input')!
    await vi.dynamicImportSettled()
    // As in a browser, where React commits when it likes and not when a test tells it to.
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false)
    input().focus()
    let typed = 0
    // Many letters between any two tasks, until the other field is there and for a moment after.
    const isTaken = () => input().getAttribute('role') === 'combobox'
    for (let task = 0, after = 0; task < 500 && after < 3; task++, after += isTaken() ? 1 : 0) {
      for (let letter = 0; letter < 20; letter++) {
        press(input())
        typed++
        await Promise.resolve()
      }
      await new Promise((resolve) => setTimeout(resolve))
    }
    vi.unstubAllGlobals()

    expect(await loaded()).toBe(input())
    expect(input().value).toHaveLength(typed)
  })

  it('waits for a word that is still being composed', async () => {
    render(field)
    const before = plain() as HTMLInputElement
    fireEvent.compositionStart(before)
    act(() => before.focus())
    await act(() => vi.dynamicImportSettled())
    expect(before).toBeInTheDocument()

    fireEvent.change(before, { target: { value: '漫画' } })
    fireEvent.compositionEnd(before)
    expect(await loaded()).toHaveValue('漫画')
  })

  it('debounces its requests', async () => {
    render(field)
    await type('emul')
    await screen.findByRole('group', { name: 'Top hits' })

    expect(asked).toHaveLength(1)
    expect(new URLSearchParams(asked[0]).get('q')).toBe('emul')
  })

  it('stops a request that a newer one replaces', async () => {
    const aborted: string[] = []
    server.use(
      http.get('/api/v1/search', async (info) => {
        const q = new URL(info.request.url).searchParams.get('q')!
        asked.push(q)
        if (q === 'de') {
          info.request.signal.addEventListener('abort', () => aborted.push(q))
          await new Promise(() => {})
        }
        return HttpResponse.json(body)
      })
    )
    render(field)
    const user = await type('de')
    await waitFor(() => expect(asked).toEqual(['de']))
    await user.type(await loaded(), 'lta')

    await screen.findByRole('group', { name: 'Top hits' })
    expect(asked).toEqual(['de', 'delta'])
    expect(aborted).toEqual(['de'])
  })

  it('says that names which are only near are the closest', async () => {
    body = answer({ loose: true, sources: [], sourcesTotal: 0 })
    render(field)
    await type('delda')

    await screen.findByRole('group', { name: 'Closest matches' })
    expect(options('Closest matches')).toEqual([[DELTA.app.name, `/apps/${DELTA.app.bundleId}`]])
    expect(screen.queryByRole('group', { name: 'Top hits' })).toBeNull()
  })

  it('says so when there is nothing at all', async () => {
    body = answer({ results: [], total: 0, sources: [], sourcesTotal: 0 })
    render(field)
    await type('zzz')

    expect(await screen.findByText('Nothing for “zzz”')).toBeInTheDocument()
  })

  it('says so when the request fails, keeps no suggestion for other words, and tries again', async () => {
    render(field)
    const user = await type('del')
    await screen.findByRole('group', { name: 'Top hits' })
    // The whole word alone, and once: on a slow machine the first of its letters are asked for on their own.
    let hasFailed = false
    server.use(
      http.get('/api/v1/search', (call) => {
        if (hasFailed || new URL(call.request.url).searchParams.get('q') !== 'delxyz') {
          return
        }
        hasFailed = true
        return new HttpResponse(null, { status: 429 })
      })
    )
    await user.type(await loaded(), 'xyz')

    const failed = await screen.findByRole('group', { name: 'The search couldn’t be reached' })
    expect(screen.queryByRole('group', { name: 'Top hits' })).toBeNull()
    expect(screen.queryByText(/Nothing for/)).toBeNull()

    // From the keyboard, because Tab would leave the field and close the panel.
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(within(failed).getByRole('option')).toHaveAttribute('data-highlighted'))
    await user.keyboard('{Enter}')

    await screen.findByRole('group', { name: 'Top hits' })
    expect(await loaded()).toHaveValue('delxyz')
    expect(new URLSearchParams(asked.at(-1)).get('q')).toBe('delxyz')
  })

  it('says without a network that the reader is offline, and still has their own searches', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    server.use(http.get('/api/v1/search', () => HttpResponse.error()))
    remember('zzz top')
    render(field)
    await type('zzz')

    await screen.findByRole('group', { name: 'You’re offline' })
    expect(options('Recent')).toEqual([['zzz top', '/apps?q=zzz+top']])
  })

  it('claims nothing of a word that is still being composed, which it has not asked about', async () => {
    body = answer({ results: [], total: 0, sources: [], sourcesTotal: 0 })
    render(field)
    await userEvent.click(plain())
    const input = (await loaded()) as HTMLInputElement
    fireEvent.compositionStart(input)
    fireEvent.input(input, { target: { value: 'か' }, isComposing: true, inputType: 'insertCompositionText' })
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)))

    expect(asked).toEqual([])
    expect(screen.queryByText(/Nothing for/)).toBeNull()

    fireEvent.compositionEnd(input)
    expect(await screen.findByText('Nothing for “か”')).toBeInTheDocument()
    expect(asked).toHaveLength(1)
  })

  it('keeps what was there while the next request runs, marked busy', async () => {
    render(field)
    const user = await type('del')
    await screen.findByRole('group', { name: 'Top hits' })
    server.use(http.get('/api/v1/search', () => new Promise<never>(() => {})))
    await user.type(await loaded(), 't')

    await waitFor(() => expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true'))
    expect(options('Top hits')).toHaveLength(1)
  })

  it('has the labels of a result’s row, so two apps of one name are two suggestions', async () => {
    body = answer({ results: [toApiListing(DELTA), toApiListing(DELTA_BETA)], total: 2 })
    render(field)
    await type('delta')
    const hits = within(await screen.findByRole('group', { name: 'Top hits' }))

    expect(hits.getByRole('option', { name: /^Delta Beta/ })).toHaveAttribute(
      'href',
      '/apps/com.rileytestut.Delta.Beta'
    )
    expect(hits.getAllByRole('option')[0]).not.toHaveAccessibleName(/Beta/)
  })

  it('has the initial of a mature source, as its row in the directory does', async () => {
    const pictured = { ...STIX, iconUrl: 'https://cdn.example/stix.png' }
    body = answer({ sources: [toApiSource({ ...pictured, sensitive: true })] })
    render(field)
    await type('stix')
    const group = await screen.findByRole('group', { name: 'Sources' })

    expect(group.querySelector('[data-slot="source-icon-fallback"]')).toHaveTextContent('S')
    expect(group.querySelector('img')).toBeNull()
  })

  it('has a source’s name once, and the next one in its place', async () => {
    const named = (slug: string, name: string) => ({ ...toApiSource(STIX), slug, name })
    body = answer({
      sources: [
        named('q', 'Quantum'),
        named('q2', 'quantum'),
        named('d', 'Other'),
        named('q3', 'Quantum'),
        named('e', 'Third')
      ],
      sourcesTotal: 5
    })
    render(field)
    await type('delta')
    await screen.findByRole('group', { name: 'Sources' })

    expect(options('Sources')).toEqual([
      ['Quantum', '/sources/q'],
      ['Other', '/sources/d'],
      ['Third', '/sources/e']
    ])
    expect(screen.queryByRole('button', { name: /^(Get|Add) / })).toBeNull()
  })

  it('shows no picture of a mature app', async () => {
    const mature = { ...DELTA, app: { ...DELTA.app, iconUrl: 'https://example.com/mature.png', sensitive: true } }
    body = answer({ results: [toApiListing(mature)] })
    render(field)
    await type('del')
    const hit = await screen.findByRole('option', { name: new RegExp(DELTA.app.name) })

    expect(hit.querySelector('img')).toBeNull()
    expect(hit).toHaveTextContent('D')
  })

  it('asks for the reader’s store', async () => {
    document.cookie = 'altshelf-store=pal'
    render(field)
    await type('del')
    await screen.findByRole('group', { name: 'Top hits' })
    document.cookie = 'altshelf-store=; max-age=0'

    expect(new URLSearchParams(asked.at(-1)).get('store')).toBe('pal')
  })

  it('has no axe violations open', async () => {
    remember('emulator')
    render(<main>{field}</main>)
    await type('emu')
    await screen.findByRole('group', { name: 'Top hits' })
    const results = await axe(document.body, { rules: { region: { enabled: false } } })

    expect(results.violations).toEqual([])
  })
})
