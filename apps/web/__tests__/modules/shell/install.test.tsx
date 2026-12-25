import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { Install } from '@/modules/shell/install'
import { countVisit, wasOffered } from '@/modules/shell/install-offer'
import { InstallRow, OFFER_AFTER_MS } from '@/modules/shell/install-row'
import { render, renderOnServer } from '../../helpers/render'

const PHONE = { width: 390, height: 844 }
const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
const FIREFOX =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/145.0 Mobile/15E148 Safari/605.1.15'
const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36'

const TITLE = 'Put AltShelf on your Home Screen'
const ROW = 'Add AltShelf to your Home Screen'

const browse = (userAgent: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent)

const longAgo = () => countVisit(Date.now() - 24 * 60 * 60 * 1000)

/** The idle page, and then the moments the offer waits. */
async function pass(milliseconds = OFFER_AFTER_MS + 2000) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds)
  })
  // The sheet's own file.
  await act(async () => {
    await vi.dynamicImportSettled()
  })
}

beforeEach(() => {
  localStorage.clear()
  stubScreen(PHONE)
  browse(SAFARI)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the row', () => {
  it('opens the steps, which are this browser’s own, and counts as the offer', async () => {
    render(<InstallRow />)
    await userEvent.click(screen.getByRole('button', { name: ROW }))
    const sheet = await screen.findByRole('dialog', { name: TITLE })

    expect(
      within(sheet)
        .getAllByRole('listitem')
        .map((step) => step.textContent)
    ).toEqual([
      'Tap Share. It may be in the menu beside the address.',
      'Tap View More, or scroll down',
      'Choose Add to Home Screen',
      'Leave Open as Web App on, then tap Add'
    ])
    expect(wasOffered()).toBe(true)
  })

  it('names Share alone before iOS 26, where it is under the page, and no switch that came later', async () => {
    browse(SAFARI.replace('Version/27.0', 'Version/18.6'))
    render(<InstallRow />)
    await userEvent.click(screen.getByRole('button', { name: ROW }))
    const steps = within(await screen.findByRole('dialog', { name: TITLE })).getAllByRole('listitem')

    expect(steps[0]?.textContent).toBe('Tap Share')
    expect(steps.at(-1)?.textContent).toBe('Tap Add')
  })

  it('is not in the server’s markup, and comes once the page is idle', async () => {
    expect(renderOnServer(<Install />)).not.toContain(ROW)
    render(<Install />)

    expect(await screen.findByRole('button', { name: ROW }, { timeout: 5000 })).toBeInTheDocument()
  })

  it('is not there where the browser has no way', () => {
    browse(FIREFOX)
    render(<InstallRow />)

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('is not in the installed app', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((media: string) => ({
        matches: media === '(display-mode: standalone)',
        media,
        addEventListener: () => {},
        removeEventListener: () => {}
      }))
    )
    render(<InstallRow />)

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('names the Dock on a Mac', async () => {
    browse(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15'
    )
    stubScreen({ width: 1440 })
    render(<InstallRow />)
    await userEvent.click(screen.getByRole('button', { name: 'Add AltShelf to your Dock' }))

    expect(await screen.findByRole('dialog', { name: 'Put AltShelf in your Dock' })).toBeInTheDocument()
  })

  it('asks the browser where it installs by itself, and closes with its answer', async () => {
    browse(ANDROID)
    render(<InstallRow />)
    expect(screen.queryByRole('button')).toBeNull()
    const prompt = vi.fn<() => Promise<void>>(async () => {})
    act(() => {
      window.dispatchEvent(
        Object.assign(new Event('beforeinstallprompt'), {
          prompt,
          userChoice: Promise.resolve({ outcome: 'accepted' })
        })
      )
    })
    await userEvent.click(screen.getByRole('button', { name: ROW }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Install' }))

    expect(prompt).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    // There is nothing left to offer.
    expect(screen.queryByRole('button', { name: ROW })).toBeNull()
  })
})

describe('the offer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
  })

  it('is not made on a first visit', async () => {
    render(<InstallRow isOffered />)
    await pass()

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(wasOffered()).toBe(false)
  })

  it('is made once, on the second, after a few seconds', async () => {
    longAgo()
    const view = render(<InstallRow isOffered />)
    await pass(OFFER_AFTER_MS - 1000)
    expect(screen.queryByRole('dialog')).toBeNull()
    await pass()
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument()
    view.unmount()

    render(<InstallRow isOffered />)
    await pass()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('waits until nobody has scrolled for a few seconds, the page or a shelf on it', async () => {
    longAgo()
    render(
      <>
        <ul data-testid='shelf' />
        <InstallRow isOffered />
      </>
    )
    await pass(OFFER_AFTER_MS - 1000)
    act(() => void window.dispatchEvent(new Event('scroll')))
    await pass(OFFER_AFTER_MS - 1000)
    act(() => void screen.getByTestId('shelf').dispatchEvent(new Event('scroll')))
    await pass(OFFER_AFTER_MS - 1000)
    expect(screen.queryByRole('dialog')).toBeNull()

    await pass(2000)
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument()
  })

  it('gives way to what is open, and is made another time', async () => {
    longAgo()
    const view = render(
      <>
        <div role='menu' />
        <InstallRow isOffered />
      </>
    )
    await pass()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(wasOffered()).toBe(false)
    view.unmount()

    render(<InstallRow isOffered />)
    await pass()
    expect(screen.getByRole('dialog', { name: TITLE })).toBeInTheDocument()
  })

  it('is not made over another page, or behind another app', async () => {
    longAgo()
    const view = render(<InstallRow isOffered />)
    view.rerender(<p>Another page</p>)
    await pass()
    expect(wasOffered()).toBe(false)

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    render(<InstallRow isOffered />)
    await pass()
    expect(wasOffered()).toBe(false)
  })
})
