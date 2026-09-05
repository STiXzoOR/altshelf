import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { Shelf } from '@/components/storefront/shelf'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The horizontal strip. It is a native scroll container on purpose — `docs/ui-drift/README.md` records why
 * `carousel` is not used — so the assertions here are about the arrows, which are the only part that is ours.
 */

function listIn(container: HTMLElement): HTMLElement {
  const list = container.querySelector('[data-slot="shelf-list"]')
  if (list === null) {
    throw new Error('no shelf list rendered')
  }
  return list as HTMLElement
}

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => vi.unstubAllGlobals())

describe('shelf', () => {
  it('renders its children in a scroll container', () => {
    const view = render(
      <Shelf label='New and updated'>
        <div>Delta</div>
      </Shelf>
    )

    expect(listIn(view.container)).toHaveTextContent('Delta')
  })

  it('scrolls by one full column of the strip when an arrow is pressed', async () => {
    const view = render(
      <Shelf label='New and updated'>
        <div>Delta</div>
      </Shelf>
    )
    const list = listIn(view.container)
    const scrollBy = vi.fn()

    list.scrollBy = scrollBy
    Object.defineProperty(list, 'clientWidth', { value: 640, configurable: true })
    await userEvent.click(screen.getByRole('button', { name: 'Scroll forward' }))

    expect(scrollBy).toHaveBeenCalledWith({ left: 640, behavior: 'smooth' })
  })

  it('scrolls backwards from the other arrow', async () => {
    const view = render(
      <Shelf label='New and updated'>
        <div>Delta</div>
      </Shelf>
    )
    const list = listIn(view.container)
    const scrollBy = vi.fn()

    list.scrollBy = scrollBy
    Object.defineProperty(list, 'clientWidth', { value: 640, configurable: true })
    await userEvent.click(screen.getByRole('button', { name: 'Scroll back' }))

    expect(scrollBy).toHaveBeenCalledWith({ left: -640, behavior: 'smooth' })
  })

  it('keeps the arrows out of the tab order, because the strip itself is already reachable', () => {
    // A keyboard reader scrolls the container with the arrow keys. Two extra stops per shelf, on a page with six
    // of them, is twelve stops that lead nowhere a reader could not already go.
    render(
      <Shelf label='New and updated'>
        <div>Delta</div>
      </Shelf>
    )

    for (const arrow of screen.getAllByRole('button')) {
      expect(arrow).toHaveAttribute('tabindex', '-1')
    }
  })

  it('takes the arrow labels as props', () => {
    render(
      <Shelf label='New and updated' previousLabel='Reculer' nextLabel='Avancer'>
        <div>Delta</div>
      </Shelf>
    )

    expect(screen.getByRole('button', { name: 'Avancer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reculer' })).toBeInTheDocument()
  })

  /** The App Store's Apps tab leads with one hero card at a time, paged by the dots in its corner. */
  describe('with paging dots', () => {
    function renderPaged() {
      const view = render(
        <Shelf label='Featured' columns='shelf-cols-1' dots>
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
        </Shelf>
      )
      const list = listIn(view.container)
      Object.defineProperty(list, 'clientWidth', { value: 1000, configurable: true })
      return { view, list }
    }

    it('draws one dot per card, over the strip, with the first current', () => {
      const paged = renderPaged()
      const dots = paged.view.container.querySelector('[data-slot="shelf-dots"]') as HTMLElement

      // From lg only: the iOS hero has no dots, a swipe pages it, and a phone's row has the pill where they would sit.
      expect(dots).toHaveClass('absolute', 'hidden', 'lg:flex')
      expect(within(dots).getAllByRole('button')).toHaveLength(3)
      expect(within(dots).getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'true')
      expect(within(dots).getByRole('button', { name: 'Page 3' })).not.toHaveAttribute('aria-current')
    })

    it('pages to a card when its dot is pressed', async () => {
      const paged = renderPaged()
      const scrollTo = vi.fn()
      paged.list.scrollTo = scrollTo

      await userEvent.click(
        within(paged.view.container.querySelector('[data-slot="shelf-dots"]') as HTMLElement).getByRole('button', {
          name: 'Page 3'
        })
      )

      expect(scrollTo).toHaveBeenCalledWith({ left: 2000, behavior: 'smooth' })
    })

    it('moves the current dot as the strip scrolls', () => {
      const paged = renderPaged()
      const dots = within(paged.view.container.querySelector('[data-slot="shelf-dots"]') as HTMLElement)

      Object.defineProperty(paged.list, 'scrollLeft', { value: 2000, configurable: true })
      act(() => {
        paged.list.dispatchEvent(new Event('scroll'))
      })

      expect(dots.getByRole('button', { name: 'Page 3' })).toHaveAttribute('aria-current', 'true')
      expect(dots.getByRole('button', { name: 'Page 1' })).not.toHaveAttribute('aria-current')
    })

    it('draws no dots unless asked, and none for a single card', () => {
      const one = render(
        <Shelf label='Featured' columns='shelf-cols-1' dots>
          <div>Only</div>
        </Shelf>
      )
      expect(one.container.querySelector('[data-slot="shelf-dots"]')).toBeNull()
      one.unmount()

      const plain = render(
        <Shelf label='New and updated'>
          <div>One</div>
          <div>Two</div>
        </Shelf>
      )
      expect(plain.container.querySelector('[data-slot="shelf-dots"]')).toBeNull()
    })

    it('has no axe violations with dots', async () => {
      const paged = renderPaged()
      const results = await axe(paged.view.container)

      expect(results.violations.map((violation) => violation.id)).toEqual([])
    })
  })

  it('has no axe violations', async () => {
    const view = render(
      <Shelf label='New and updated'>
        <div>Delta</div>
      </Shelf>
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  /**
   * apps.apple.com shows whole cards across its column — five chart cards, three Today cards — and clips the
   * next one hard at the column's edge rather than fading it. The columns are the caller's, as `shelf-cols-*`
   * steps per breakpoint, and the strip lays them out on a grid so a card is never a fraction of the column.
   */
  describe('the columns', () => {
    it('lays the columns out on the grid the caller names, and snaps every child', () => {
      const view = render(
        <Shelf label='Top sources' columns='shelf-cols-2 lg:shelf-cols-5'>
          <div>Delta</div>
        </Shelf>
      )
      const list = listIn(view.container)

      expect(list).toHaveClass('grid', 'grid-flow-col', 'shelf-cols-2', 'lg:shelf-cols-5', '*:snap-start')
    })

    it('clips at the column rather than fading, as apps.apple.com does', () => {
      const view = render(
        <Shelf label='Top sources' columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )

      expect(listIn(view.container)).not.toHaveClass('scroll-fade-x')
    })

    it('bleeds to the screen edge below lg, where iOS scrolls a shelf under the gutter', () => {
      const view = render(
        <Shelf label='Top sources' columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )

      expect(listIn(view.container)).toHaveClass('-mx-4', 'px-4', 'scroll-px-4', 'lg:mx-0', 'lg:px-0')
    })

    it('gaps its columns by the gutter below lg, so the next card starts at the screen edge and not a sliver before it', () => {
      const view = render(
        <Shelf label='Featured' columns='shelf-cols-1'>
          <div>Delta</div>
        </Shelf>
      )

      expect(listIn(view.container)).toHaveClass('shelf-gap-4', 'sm:shelf-gap-6')
      expect(listIn(view.container)).not.toHaveClass('shelf-gap-3')
    })

    it('keeps the arrows in the gutter beside the column, off the cards', () => {
      render(
        <Shelf label='Top sources' columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )

      expect(screen.getByRole('button', { name: 'Scroll back' })).toHaveClass('-left-9')
      expect(screen.getByRole('button', { name: 'Scroll forward' })).toHaveClass('-right-9')
    })

    it('stays a strip of the caller’s own widths when no columns are named', () => {
      const view = render(
        <Shelf label='Screenshots'>
          <div className='w-36'>One</div>
        </Shelf>
      )

      expect(listIn(view.container)).toHaveClass('flex')
      expect(listIn(view.container)).not.toHaveClass('grid')
    })
  })
})
