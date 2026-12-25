import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Listing } from '@altshelf/constants/catalog'
import { LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { LockupColumns } from '@/components/storefront/lockup-columns'
import { comingNow, forgetComing } from '@/modules/shell/coming-page'
import { render, renderOnServer } from '../../helpers/render'

const LISTINGS: Listing[] = Array.from({ length: 15 }, (_, index) => ({
  app: {
    bundleId: `org.example.app${index + 1}`,
    name: `App ${index + 1}`,
    labels: [],
    tint: 'oklch(0.5 0.1 20)',
    screenshots: [{ url: `https://example.org/${index}.png` }]
  },
  kinds: ['ipa']
}))

const shelf = () => (
  <LockupColumns
    listings={LISTINGS}
    label='Recent'
    shelfWords={{ previous: 'Back', next: 'On' }}
    getLabel='Get'
    hrefFor={(id) => `/apps/${id}`}
    labelWords={LABEL_WORDS}
    ranked
  />
)

const names = () => screen.getAllByRole('link').map((link) => link.textContent)

/** What the browser says of the shelf, which is told of it once it is near the screen. */
let tell: (isNear: boolean) => void = () => {}

beforeEach(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: Pick<IntersectionObserverEntry, 'isIntersecting'>[]) => void) {
        tell = (isNear) => callback([{ isIntersecting: isNear }])
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
})
afterEach(() => vi.unstubAllGlobals())

describe('a shelf’s columns', () => {
  it.each([
    { device: 'phone', width: 390, hasTouch: true, columns: 2 },
    { device: 'iPad', width: 820, hasTouch: true, columns: 3 },
    { device: 'desktop', width: 1280, hasTouch: false, columns: 4 }
  ])('are drawn as far as the $device shows them, and the rest once the shelf is near', (screenOf) => {
    stubScreen(screenOf)
    render(shelf())
    expect(names()).toHaveLength(screenOf.columns * 3)

    act(() => tell(false))
    expect(names()).toHaveLength(screenOf.columns * 3)
    act(() => tell(true))
    expect(names()).toHaveLength(15)
    expect(names()[14]).toContain('15')
  })

  it('are in the server’s markup as far as the widest screen shows them, because it knows no device', () => {
    expect(renderOnServer(shelf()).match(/data-slot="lockup"/g)).toHaveLength(12)
  })

  it('are not drawn between a touch and its click, which Safari would then leave out', async () => {
    stubScreen({ width: 390, hasTouch: true })
    render(shelf())
    const drawn = names().length
    fireEvent.touchStart(document.body)
    act(() => tell(true))
    expect(names()).toHaveLength(drawn)

    fireEvent.click(document.body)
    await waitFor(() => expect(names()).toHaveLength(15))
  })

  it('are in the page as soon as it was found free of a finger, because one can land before React’s next turn', () => {
    stubScreen({ width: 390, hasTouch: true })
    render(shelf())
    // Not in `act`, which would hide the wait.
    tell(true)

    expect(names()).toHaveLength(15)
  })

  it('come to the browser as what a row draws, and nothing else of the app', () => {
    const strip = LockupColumns({ ...shelf().props })

    expect(JSON.stringify(strip.props)).not.toMatch(/screenshots|"tint"/)
  })

  it('say which app a press asks for, with its colour as a header paints it, and a press for another tab does not', () => {
    render(shelf())
    const row = screen.getByRole('link', { name: /App 2/ })
    const stay = (event: Event) => event.preventDefault()
    window.addEventListener('click', stay)
    fireEvent.click(row, { metaKey: true })
    expect(comingNow()).toBeUndefined()

    fireEvent.click(row)
    expect(comingNow()).toMatchObject({
      href: '/apps/org.example.app2',
      listing: { app: { name: 'App 2' } },
      ground: expect.stringMatching(/^oklch/)
    })
    act(() => forgetComing())
    window.removeEventListener('click', stay)
  })
})
