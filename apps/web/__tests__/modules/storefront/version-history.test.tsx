import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { VersionHistory } from '@/modules/storefront/version-history'
import { render } from '../../helpers/render'

const push = vi.fn<(href: string) => void>()
vi.mock('@/i18n/navigation', async (importOriginal) => {
  const navigation = await importOriginal<typeof import('@/i18n/navigation')>()
  return { ...navigation, useRouter: () => ({ ...navigation.useRouter(), push, prefetch: () => undefined }) }
})

const asked: string[] = []
type Answer = Response | Promise<Response>
let answer: () => Answer = () =>
  HttpResponse.json({ versions: [{ version: '1.7.1', notes: 'Nintendo DS.' }, { version: '1.7.0' }] })
const server = setupServer(
  http.get('*/api/versions', ({ request }) => {
    asked.push(new URL(request.url).search)
    return answer()
  })
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => stubScreen({ width: 1440, height: 900 }))
afterEach(() => {
  asked.length = 0
  push.mockReset()
  vi.unstubAllGlobals()
})
afterAll(() => server.close())

const HREF = '/apps/com.rileytestut.Delta/versions'
const show = (device: 'desktop' | 'phone' | 'tablet' = 'desktop') =>
  render(
    <VersionHistory href={HREF} section='What’s New' app='com.rileytestut.Delta' description='Delta · STiX Apps' />,
    { device }
  )

/** A press, and whether the browser would still follow the link. */
async function press(keys?: string): Promise<boolean> {
  let isFollowed = false
  const watch = (event: MouseEvent) => {
    isFollowed = !event.defaultPrevented
    event.preventDefault()
  }
  window.addEventListener('click', watch, { once: true })
  const user = userEvent.setup()
  // Held for the click that follows it.
  if (keys !== undefined) {
    await user.keyboard(keys)
  }
  await user.click(screen.getByRole('link', { name: 'Version History What’s New' }))
  window.removeEventListener('click', watch)
  return isFollowed
}

describe('version history', () => {
  it('is a link to the page with the list, named alike on every device', () => {
    show()

    expect(screen.getByRole('link', { name: 'Version History What’s New' })).toHaveAttribute('href', HREF)
  })

  it('opens the list in a dialog on a desktop, without leaving the page, and gives the focus back', async () => {
    const view = show()

    expect(await press()).toBe(false)
    const dialog = await screen.findByRole('dialog', { name: 'Version History' })

    expect(dialog).toHaveAccessibleDescription('Delta · STiX Apps')
    expect(
      within(dialog)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(['1.7.1', '1.7.0'])
    expect(asked).toEqual(['?app=com.rileytestut.Delta'])
    expect((await axe(dialog)).violations.map((violation) => violation.id)).toEqual([])

    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(view.container.querySelector('a')).toHaveFocus()
    expect(push).not.toHaveBeenCalled()
  })

  it('asks for the list when a pointer heads for it, and once', async () => {
    show()
    await userEvent.hover(screen.getByRole('link'))
    await waitFor(() => expect(asked).toHaveLength(1))
    await press()

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(asked).toHaveLength(1)
  })

  it('goes to the page where the list cannot be had', async () => {
    const whole = answer
    answer = () => new HttpResponse(null, { status: 500 })
    show()
    await press()

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith(HREF))
    expect(screen.queryByRole('dialog')).toBeNull()
    answer = whole
  })

  it('goes to the page when the list is not there soon, and says meanwhile that it is at work', async () => {
    const whole = answer
    answer = () => new Promise<Response>(() => undefined)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    show()
    await press()

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('aria-busy', 'true')
    // Another press meanwhile asks for nothing more.
    await press()
    await vi.advanceTimersByTimeAsync(3000)

    expect(push).toHaveBeenCalledExactlyOnceWith(HREF)
    await waitFor(() => expect(link).not.toHaveAttribute('aria-busy'))
    expect(asked).toHaveLength(1)
    vi.useRealTimers()
    answer = whole
  })

  it.each(['{Meta>}', '{Control>}', '{Shift>}'])('leaves a press with a key held to the browser: %s', async (keys) => {
    show()

    expect(await press(keys)).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it.each([
    ['phone', { width: 390, height: 844, hasTouch: true }],
    ['tablet', { width: 1180, height: 820, hasTouch: true }]
  ] as const)('is followed on a %s, and asks for nothing but the page', async (device, size) => {
    stubScreen(size)
    show(device)
    const link = screen.getByRole('link')
    await userEvent.hover(link)
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    // Next's own link takes the click over and pushes; ours has to have left it alone, so no list is asked for.
    link.dispatchEvent(click)

    expect(asked).toEqual([])
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
