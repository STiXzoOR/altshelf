import * as React from 'react'
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type * as Navigation from '@/i18n/navigation'
import { forgetComing, isAskedFor } from '@/modules/shell/coming-page'
import { render } from '../../helpers/render.tsx'

/**
 * What the site's `Link` is told, link by link.
 *
 * Under Vitest `next/link` is the pages router's, which watches every link it renders and never prefetches outside a
 * production build, so jsdom cannot show the difference between the two. `cache.spec.ts` counts the requests of a real
 * visit; this holds the one word that decides it. The link itself is the real one.
 */
const told = vi.hoisted(() => new Map<unknown, unknown>())

vi.mock('@/i18n/navigation', async (importOriginal) => {
  const actual = await importOriginal<typeof Navigation>()

  return {
    ...actual,
    Link: (props: React.ComponentProps<typeof actual.Link>) => {
      told.set(props.href, props.prefetch)
      return <actual.Link {...props} />
    }
  }
})

const IntentLink = (await import('@/components/storefront/intent-link')).IntentLink
const Link = (await import('@/i18n/navigation')).Link
const useRouter = (await import('@/i18n/navigation')).useRouter

const prefetch = vi.fn<AppRouterInstance['prefetch']>()
const router: AppRouterInstance = {
  back: () => {},
  forward: () => {},
  refresh: () => {},
  push: () => {},
  replace: () => {},
  prefetch,
  bfcacheId: 'test'
}

const show = (ui: React.ReactNode) => render(<AppRouterContext.Provider value={router}>{ui}</AppRouterContext.Provider>)

afterEach(() => {
  forgetComing()
  prefetch.mockClear()
  told.clear()
})

describe('a link that prefetches on intent', () => {
  it('does not prefetch when it scrolls into view', () => {
    show(<IntentLink href='/apps'>Apps</IntentLink>)

    expect(told.get('/apps')).toBe(false)
    expect(prefetch).not.toHaveBeenCalled()
  })

  it.each([
    ['pointer enter', fireEvent.pointerEnter],
    ['focus', fireEvent.focus],
    ['touch start', fireEvent.touchStart]
  ])('prefetches on %s', (_name, reach) => {
    show(<IntentLink href='/apps'>Apps</IntentLink>)
    reach(screen.getByRole('link'))

    expect(prefetch).toHaveBeenCalledTimes(1)
    expect(prefetch.mock.calls[0]?.[0]).toBe('/apps')
  })

  it('prefetches once on pointer enter, focus or touch start', () => {
    show(<IntentLink href='/apps'>Apps</IntentLink>)
    const link = screen.getByRole('link')
    fireEvent.pointerEnter(link)
    fireEvent.focus(link)
    fireEvent.touchStart(link)

    expect(prefetch).toHaveBeenCalledTimes(1)
  })

  it('prefetches again when it points somewhere else', () => {
    const shown = show(<IntentLink href='/apps?page=2'>Next</IntentLink>)
    fireEvent.pointerEnter(screen.getByRole('link'))
    shown.rerender(
      <AppRouterContext.Provider value={router}>
        <IntentLink href='/apps?page=3'>Next</IntentLink>
      </AppRouterContext.Provider>
    )
    fireEvent.pointerEnter(screen.getByRole('link'))

    expect(prefetch.mock.calls.map(([href]) => href)).toEqual(['/apps?page=2', '/apps?page=3'])
  })

  it('still tells whoever rendered it', () => {
    const onPointerEnter = vi.fn<() => void>()
    const onFocus = vi.fn<() => void>()
    const onTouchStart = vi.fn<() => void>()
    show(
      <IntentLink href='/apps' onPointerEnter={onPointerEnter} onFocus={onFocus} onTouchStart={onTouchStart}>
        Apps
      </IntentLink>
    )
    const link = screen.getByRole('link')
    fireEvent.pointerEnter(link)
    fireEvent.focus(link)
    fireEvent.touchStart(link)

    expect(onPointerEnter).toHaveBeenCalledTimes(1)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onTouchStart).toHaveBeenCalledTimes(1)
  })

  it('hands its anchor to whoever draws a control as a link', () => {
    const ref = React.createRef<HTMLAnchorElement>()
    show(
      <IntentLink href='/apps' ref={ref}>
        Apps
      </IntentLink>
    )

    expect(ref.current).toBe(screen.getByRole('link', { name: 'Apps' }))
  })

  it('looks pressed until its page comes, where nothing is known of that page', () => {
    show(<IntentLink href='/news'>News</IntentLink>)
    const link = screen.getByRole('link', { name: 'News' })
    window.addEventListener('click', (event) => event.preventDefault(), { once: true })
    fireEvent.click(link)
    expect(link).toHaveAttribute('data-pending')

    act(() => forgetComing())
    expect(link).not.toHaveAttribute('data-pending')
  })

  it('asks once for a page that is on its way, however often it is pressed, and again after ten seconds', () => {
    vi.useFakeTimers()
    show(<IntentLink href='/news'>News</IntentLink>)
    const link = screen.getByRole('link', { name: 'News' })
    // Whether the router's link would follow the press.
    const isFollowed = () => {
      const press = new MouseEvent('click', { bubbles: true, cancelable: true })
      let isLeft = true
      window.addEventListener(
        'click',
        (event) => {
          isLeft = !event.defaultPrevented
          event.preventDefault()
        },
        { once: true }
      )
      act(() => {
        link.dispatchEvent(press)
      })
      return isLeft
    }

    expect(isFollowed()).toBe(true)
    expect(isFollowed()).toBe(false)
    expect(link).toHaveAttribute('data-pending')
    vi.advanceTimersByTime(10_000)
    expect(isFollowed()).toBe(true)
    act(() => forgetComing())
    expect(isFollowed()).toBe(true)
    act(() => forgetComing())
    vi.useRealTimers()
  })

  it('counts again after a press on any other link, and after any other way to a page', () => {
    function Push() {
      const navigate = useRouter()
      return (
        <button type='button' onClick={() => navigate.push('/about')}>
          Push
        </button>
      )
    }
    show(
      <>
        <IntentLink href='/news'>News</IntentLink>
        <Link href='/games'>Games</Link>
        <Push />
      </>
    )
    const stay = (event: Event) => event.preventDefault()
    window.addEventListener('click', stay)
    const pressNews = () => fireEvent.click(screen.getByRole('link', { name: 'News' }))

    pressNews()
    fireEvent.click(screen.getByRole('link', { name: 'Games' }))
    expect(isAskedFor('/news')).toBe(false)
    expect(isAskedFor('/games')).toBe(true)

    pressNews()
    expect(isAskedFor('/news')).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Push' }))
    expect(isAskedFor('/news')).toBe(false)
    window.removeEventListener('click', stay)
  })
})
