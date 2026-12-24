import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { Screenshot } from '@altshelf/constants/catalog'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { DESKTOP_QUERY } from '@altshelf/ui/lib/device-class'
import { Screenshots } from '@/components/storefront/screenshots'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** Preview: one shelf of a publisher's screenshots, in which every picture keeps its own shape. */

const HOST = 'https://raw.githubusercontent.com/example/altsource/main'
const PORTRAIT: Screenshot = { url: `${HOST}/tall.png`, width: 1000, height: 2000, device: 'iphone' }
const LANDSCAPE: Screenshot = { url: `${HOST}/wide.png`, width: 2000, height: 1000, device: 'iphone' }
const UNMEASURED: Screenshot = { url: `${HOST}/unknown.png` }

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

const show = (screenshots: readonly Screenshot[] = DELTA.app.screenshots ?? [], sensitive = false) =>
  render(
    <Screenshots
      screenshots={screenshots}
      title='Preview'
      names={screenshots.map((_, index) => `Delta, screenshot ${index + 1}`)}
      closeLabel='Close'
      shelfWords={{ previous: 'Scroll back', next: 'Scroll forward' }}
      sensitive={sensitive}
      revealLabel='Show this artwork'
    />
  )

const imageOf = (view: ReturnType<typeof show>): HTMLImageElement => {
  const image = view.container.querySelector<HTMLImageElement>('[data-slot="screenshot-image"]')
  expect(image).not.toBeNull()
  return image as HTMLImageElement
}

describe('screenshots', () => {
  it('is one shelf under its title, an iPad’s after an iPhone’s, with no tabs to choose between them', () => {
    show([{ ...PORTRAIT, url: `${HOST}/ipad.png`, device: 'ipad' }, PORTRAIT])

    expect(screen.getByRole('heading', { level: 2, name: 'Preview' })).toBeInTheDocument()
    expect(screen.queryByRole('tablist')).toBeNull()
    const shelf = screen.getByRole('group', { name: 'Preview' })
    const pictures = [...shelf.querySelectorAll('img')].map((image) => image.getAttribute('src') ?? '')
    expect(pictures).toHaveLength(2)
    expect(decodeURIComponent(pictures[0]!)).toContain('tall.png')
  })

  it('names each picture once, on what opens it', () => {
    show([PORTRAIT, LANDSCAPE])

    expect(screen.getByRole('button', { name: 'Delta, screenshot 1' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delta, screenshot 2' })).toBeInTheDocument()
    // Words in the image would be painted in an empty box while it loads, and where it never does.
    expect(screen.queryByAltText(/screenshot/)).toBeNull()
  })

  it('keeps a tall one at the shelf’s height and a wide one at its own width', () => {
    const tall = show([PORTRAIT])
    expect(tall.container.querySelector('[data-slot="screenshot"]')).toHaveClass(
      'h-[min(433px,58dvh)]',
      'desktop:h-125'
    )
    tall.unmount()

    const wide = show([LANDSCAPE]).container.querySelector<HTMLElement>('[data-slot="screenshot"]')
    expect(wide).toHaveClass('w-[min(80vw,480px)]', 'desktop:w-140')
    expect(wide?.style.aspectRatio).toBe('2000 / 1000')
  })

  it.each([
    ['a tall one', PORTRAIT, `${DESKTOP_QUERY} 250px, 217px`],
    ['a wide one', LANDSCAPE, `${DESKTOP_QUERY} 560px, min(80vw, 480px)`]
  ])('asks for %s at the width it is drawn at', (_shape, shot, sizes) => {
    expect(imageOf(show([shot]))).toHaveAttribute('sizes', sizes)
  })

  const tileOf = (view: ReturnType<typeof show>) =>
    view.container.querySelector<HTMLElement>('[data-slot="screenshot"]')!

  /** The picture arrives, of the size it turns out to have. */
  const arrive = (image: HTMLImageElement, width: number, height: number) => {
    Object.defineProperties(image, {
      naturalWidth: { value: width, configurable: true },
      naturalHeight: { value: height, configurable: true }
    })
    fireEvent.load(image)
  }

  it('gives one of no known size a phone’s shape until it comes, through the optimiser where it knows the host', () => {
    const view = show([UNMEASURED])

    expect(tileOf(view).style.aspectRatio).toBe('9 / 19.5')
    expect(tileOf(view)).toHaveClass('h-[min(433px,58dvh)]')
    expect(imageOf(view).getAttribute('src')).toMatch(/^\/_next\/image\?/)
    expect(imageOf(view)).toHaveAttribute('sizes', `${DESKTOP_QUERY} 231px, 200px`)
  })

  it('takes the shape of the picture when it comes, a wide one with a width of its own', async () => {
    const view = show([UNMEASURED])
    arrive(imageOf(view), 1600, 900)

    await waitFor(() => expect(tileOf(view).style.aspectRatio).toBe('1600 / 900'))
    expect(tileOf(view)).toHaveClass('w-[min(80vw,480px)]')
    expect(imageOf(view)).toHaveAttribute('sizes', `${DESKTOP_QUERY} 560px, min(80vw, 480px)`)
  })

  it('asks for no other files when it takes another shape, or one the optimiser refused would be asked for again', async () => {
    const view = show([UNMEASURED])
    const before = imageOf(view).getAttribute('srcset')
    expect(before).toMatch(/_next\/image/)
    arrive(imageOf(view), 1600, 900)
    await waitFor(() => expect(tileOf(view).style.aspectRatio).toBe('1600 / 900'))

    expect(imageOf(view).getAttribute('srcset')).toBe(before)
  })

  it('takes those still to come for the shape of the first that came, so a shelf of wide ones is no taller than they are', async () => {
    const view = show([UNMEASURED, { url: `${HOST}/second.png` }, PORTRAIT])
    arrive(imageOf(view), 1600, 900)

    const shapes = () =>
      [...view.container.querySelectorAll<HTMLElement>('[data-slot="screenshot"]')].map(
        (tile) => tile.style.aspectRatio
      )
    await waitFor(() => expect(shapes()).toEqual(['1600 / 900', '1600 / 900', '1000 / 2000']))

    // One that turns out otherwise has its own.
    arrive(view.container.querySelectorAll<HTMLImageElement>('[data-slot="screenshot-image"]')[1]!, 900, 1600)
    await waitFor(() => expect(shapes()).toEqual(['1600 / 900', '900 / 1600', '1000 / 2000']))
  })

  it('takes the shape of one that had come before the page was ready', async () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(1200)
    vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(1600)
    const view = show([UNMEASURED])

    await waitFor(() => expect(tileOf(view).style.aspectRatio).toBe('1200 / 1600'))
    vi.restoreAllMocks()
  })

  it('lets none be wider than the screen', () => {
    expect(tileOf(show([UNMEASURED]))).toHaveClass('max-w-[calc(100vw-2*var(--gutter))]')
  })

  it('sends one from a host the optimiser does not know as published', () => {
    expect(imageOf(show([{ url: 'https://elsewhere.example/a.png' }]))).toHaveAttribute(
      'src',
      'https://elsewhere.example/a.png'
    )
  })

  it('takes a picture that failed off the shelf, and the section with the last of them', () => {
    const view = show([PORTRAIT, LANDSCAPE])
    const section = view.container.querySelector('[data-slot="screenshots"]')

    for (const item of view.container.querySelectorAll('[data-slot="screenshot-item"]')) {
      expect(item).toHaveClass('has-[img[data-broken]]:hidden')
    }
    expect(section).toHaveClass('not-has-[img:not([data-broken])]:hidden')
  })

  it('opens the one that was pressed', async () => {
    show([PORTRAIT, LANDSCAPE])
    await userEvent.click(screen.getByRole('button', { name: 'Delta, screenshot 2' }))

    const dialog = await screen.findByRole('dialog', { name: 'Delta, screenshot 2' })
    expect(within(dialog).getByRole('img')).toHaveAttribute('src', LANDSCAPE.url)
  })

  it('blurs a mature app’s until the reader lifts it, one by one', async () => {
    const view = show([PORTRAIT, LANDSCAPE], true)

    expect(view.container.querySelectorAll('[data-slot="screenshot"]')).toHaveLength(2)
    for (const shot of view.container.querySelectorAll('[data-slot="screenshot"]')) {
      expect(shot.closest('[data-slot="sensitive-content"]')).not.toBeNull()
    }

    await userEvent.click(screen.getAllByRole('button', { name: 'Show this artwork' })[0]!)
    expect(screen.getAllByRole('button', { name: 'Show this artwork' })).toHaveLength(1)
  })

  it('blurs one in the lightbox too, unless the reader has lifted it already', async () => {
    show([PORTRAIT, LANDSCAPE], true)

    // A keyboard reaches a picture under its blur.
    screen.getByRole('button', { name: 'Delta, screenshot 2' }).focus()
    await userEvent.keyboard('{Enter}')
    const blurred = await screen.findByRole('dialog')
    expect(within(blurred).getByRole('button', { name: 'Show this artwork' })).toBeInTheDocument()
    await userEvent.click(within(blurred).getByRole('button', { name: 'Close' }))

    await userEvent.click(screen.getAllByRole('button', { name: 'Show this artwork' })[0]!)
    await userEvent.click(screen.getByRole('button', { name: 'Delta, screenshot 1' }))
    const lifted = await screen.findByRole('dialog', { name: 'Delta, screenshot 1' })
    expect(within(lifted).queryByRole('button', { name: 'Show this artwork' })).toBeNull()
  })

  it('keeps the picture in the lightbox for as long as that takes to close', async () => {
    const user = userEvent.setup()
    show([PORTRAIT, LANDSCAPE])
    await user.click(screen.getByRole('button', { name: 'Delta, screenshot 2' }))
    const picture = await screen.findByRole('img', { name: 'Delta, screenshot 2' })
    // An animation that has not ended.
    const closing = { finished: new Promise(() => {}), playState: 'running', cancel: () => {} } as unknown as Animation
    Element.prototype.getAnimations = () => [closing]
    try {
      await user.keyboard('{Escape}')
      await waitFor(() => expect(document.querySelector('[data-slot="lightbox"]')).toHaveAttribute('data-closed'))

      expect(picture).toHaveAttribute('src', LANDSCAPE.url)
      expect(picture).toHaveAttribute('alt', 'Delta, screenshot 2')
    } finally {
      Reflect.deleteProperty(Element.prototype, 'getAnimations')
    }
  })

  it('remembers on the shelf what was lifted in the lightbox', async () => {
    show([PORTRAIT, LANDSCAPE], true)
    screen.getByRole('button', { name: 'Delta, screenshot 2' }).focus()
    await userEvent.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Show this artwork' }))
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }))

    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Show this artwork' })).toHaveLength(1))
    await userEvent.click(screen.getByRole('button', { name: 'Delta, screenshot 2' }))
    const again = await screen.findByRole('dialog', { name: 'Delta, screenshot 2' })
    expect(within(again).queryByRole('button', { name: 'Show this artwork' })).toBeNull()
  })

  it('renders nothing at all when the publisher shipped none', () => {
    expect(show([]).container).toBeEmptyDOMElement()
  })

  it('has no axe violations', async () => {
    const view = show([PORTRAIT, LANDSCAPE], true)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
