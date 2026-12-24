import { screen, within } from '@testing-library/react'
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
    ['a wide one', LANDSCAPE, `${DESKTOP_QUERY} 560px, (width >= 600px) 480px, 80vw`]
  ])('asks for %s at the width it is drawn at', (_shape, shot, sizes) => {
    expect(imageOf(show([shot]))).toHaveAttribute('sizes', sizes)
  })

  it('draws one of no known size without guessing at its shape', () => {
    expect(imageOf(show([UNMEASURED]))).toHaveAttribute('src', UNMEASURED.url)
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

  it('renders nothing at all when the publisher shipped none', () => {
    expect(show([]).container).toBeEmptyDOMElement()
  })

  it('has no axe violations', async () => {
    const view = show([PORTRAIT, LANDSCAPE], true)

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
