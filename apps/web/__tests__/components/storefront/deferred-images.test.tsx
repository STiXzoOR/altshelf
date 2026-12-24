import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DeferredImages } from '@/components/storefront/deferred-images'

/**
 * One observer for every deferred image on the page, rather than an island per image: the front carries sixty
 * icons from hosts the optimiser cannot reach, and sixty hydrating islands were most of its blocking time.
 */
type Callback = (entries: Array<{ isIntersecting: boolean; target: Element }>) => void

let callback: Callback | undefined
const observed: Element[] = []

beforeEach(() => {
  callback = undefined
  observed.length = 0
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(fn: Callback) {
        callback = fn
      }
      observe(node: Element) {
        observed.push(node)
      }
      unobserve() {}
      disconnect() {}
    }
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('deferred-images', () => {
  it('loads a deferred image once it comes near the viewport, and leaves the rest alone', () => {
    render(
      <>
        <DeferredImages />
        <img data-src='https://icons.example.invalid/one.png' alt='one' />
        <img data-src='https://icons.example.invalid/two.png' alt='two' />
      </>
    )
    const one = screen.getByAltText('one')
    const two = screen.getByAltText('two')

    expect(observed).toHaveLength(2)
    expect(one).not.toHaveAttribute('src')
    act(() => {
      callback?.([{ isIntersecting: true, target: one }])
    })
    expect(one).toHaveAttribute('src', 'https://icons.example.invalid/one.png')
    expect(two).not.toHaveAttribute('src')
  })

  it('marks an icon that has come, now or before it mounted, and nothing else', () => {
    const icons = (
      <>
        <img data-slot='app-icon-image' src='https://icons.example.invalid/early.png' alt='early' />
        <img data-slot='source-icon-image' src='https://icons.example.invalid/late.png' alt='late' />
        <img src='https://icons.example.invalid/shot.png' alt='shot' />
      </>
    )
    const view = render(<>{icons}</>)
    const early = screen.getByAltText('early')
    Object.defineProperty(early, 'complete', { value: true, configurable: true })
    Object.defineProperty(early, 'naturalWidth', { value: 64, configurable: true })
    view.rerender(
      <>
        {icons}
        <DeferredImages />
      </>
    )

    expect(screen.getByAltText('early')).toHaveAttribute('data-loaded')
    expect(screen.getByAltText('late')).not.toHaveAttribute('data-loaded')
    act(() => {
      screen.getByAltText('late').dispatchEvent(new Event('load'))
      screen.getByAltText('shot').dispatchEvent(new Event('load'))
    })
    expect(screen.getByAltText('late')).toHaveAttribute('data-loaded')
    expect(screen.getByAltText('shot')).not.toHaveAttribute('data-loaded')
  })

  it('renders nothing of its own', () => {
    const view = render(<DeferredImages />)

    expect(view.container).toBeEmptyDOMElement()
  })

  /**
   * The one listener behind every icon that fails: an `error` does not bubble, so it is caught in the capture
   * phase at the document, and the image is marked `data-broken` for the stylesheet to hide, which is what lets
   * the tile and the initial under it show in Chrome and WebKit alike.
   */
  describe('when an image fails to load', () => {
    const fail = (image: HTMLElement) => {
      act(() => {
        image.dispatchEvent(new Event('error'))
      })
    }

    it('marks it broken, so the tile under it shows', () => {
      render(
        <>
          <DeferredImages />
          <img src='https://icons.example.invalid/gone.png' alt='gone' />
        </>
      )
      const image = screen.getByAltText('gone')

      fail(image)

      expect(image).toHaveAttribute('data-broken')
    })

    it('retries an image the optimiser could not serve with the file as published, once, and then marks it', () => {
      render(
        <>
          <DeferredImages />
          <img
            src='/_next/image?url=https%3A%2F%2Fcdn.example.invalid%2Fa.png&w=64&q=75'
            srcSet='/_next/image?url=https%3A%2F%2Fcdn.example.invalid%2Fa.png&w=64&q=75 1x, /_next/image?url=https%3A%2F%2Fcdn.example.invalid%2Fa.png&w=128&q=75 2x'
            alt='optimised'
          />
        </>
      )
      const image = screen.getByAltText('optimised')

      fail(image)
      expect(image).toHaveAttribute('src', 'https://cdn.example.invalid/a.png')
      expect(image).not.toHaveAttribute('srcset')
      expect(image).not.toHaveAttribute('data-broken')

      fail(image)
      expect(image).toHaveAttribute('data-broken')
    })

    it('marks an image that had already failed before it mounted', () => {
      const view = render(<img src='https://icons.example.invalid/early.png' alt='early' />)
      const image = screen.getByAltText('early')
      Object.defineProperty(image, 'complete', { value: true, configurable: true })
      Object.defineProperty(image, 'naturalWidth', { value: 0, configurable: true })

      view.rerender(
        <>
          <img src='https://icons.example.invalid/early.png' alt='early' />
          <DeferredImages />
        </>
      )

      expect(image).toHaveAttribute('data-broken')
    })

    it('leaves an error from anything that is not an image alone', () => {
      render(
        <>
          <DeferredImages />
          <video data-testid='clip' />
        </>
      )
      const clip = screen.getByTestId('clip')

      act(() => {
        clip.dispatchEvent(new Event('error'))
      })

      expect(clip).not.toHaveAttribute('data-broken')
    })
  })
})
