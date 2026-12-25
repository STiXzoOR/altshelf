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

const SHELF_WORDS = { previous: 'Scroll back', next: 'Scroll forward' }

const dotsFor = (count: number) => ({
  label: 'Pages',
  pages: Array.from({ length: count }, (_, index) => `Page ${index + 1}`)
})

/** A browser's own tells of an element once it is laid out. The one these tests have otherwise tells of nothing. */
class LaidOutAtOnce {
  readonly #tell: () => void
  constructor(tell: () => void) {
    this.#tell = tell
  }
  observe(): void {
    this.#tell()
  }
  disconnect(): void {}
}

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
  vi.stubGlobal('ResizeObserver', LaidOutAtOnce)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('shelf', () => {
  it('renders its children in a scroll container', () => {
    const view = render(
      <Shelf label='New and updated' words={SHELF_WORDS}>
        <div>Delta</div>
      </Shelf>
    )

    expect(listIn(view.container)).toHaveTextContent('Delta')
  })

  it('reads and writes no layout as it mounts: a page has a dozen strips, and each would lay the page out anew', () => {
    const touched: string[] = []
    for (const name of ['scrollWidth', 'clientWidth', 'scrollLeft'] as const) {
      vi.spyOn(Element.prototype, name, 'get').mockImplementation(() => {
        touched.push(name)
        return 0
      })
    }
    vi.spyOn(Element.prototype, 'scrollLeft', 'set').mockImplementation(() => {
      touched.push('scrollLeft =')
    })
    let measure = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          measure = callback
        }
        observe() {}
        disconnect() {}
      }
    )
    render(
      <Shelf label='Featured' words={SHELF_WORDS} columns='shelf-cols-1' dots={dotsFor(2)}>
        <div>One</div>
        <div>Two</div>
      </Shelf>
    )
    expect(touched).toEqual([])

    // The browser calls it once the strip is laid out, which one that is far down the page is not.
    act(() => measure())
    expect(touched).toContain('scrollWidth')
  })

  it('scrolls by one full column of the strip when an arrow is pressed', async () => {
    const view = render(
      <Shelf label='New and updated' words={SHELF_WORDS}>
        <div>Delta</div>
      </Shelf>
    )
    const list = listIn(view.container)
    const scrollBy = vi.fn()

    list.scrollBy = scrollBy
    // A paddle with nowhere to go is disabled (§20.6), so the strip has to be wider than its window first.
    Object.defineProperty(list, 'clientWidth', { value: 640, configurable: true })
    Object.defineProperty(list, 'scrollWidth', { value: 1920, configurable: true })
    act(() => {
      list.dispatchEvent(new Event('scroll'))
    })
    await userEvent.click(screen.getByRole('button', { name: 'Scroll forward' }))

    expect(scrollBy).toHaveBeenCalledWith({ left: 640, behavior: 'smooth' })
  })

  it('scrolls backwards from the other arrow', async () => {
    const view = render(
      <Shelf label='New and updated' words={SHELF_WORDS}>
        <div>Delta</div>
      </Shelf>
    )
    const list = listIn(view.container)
    const scrollBy = vi.fn()

    list.scrollBy = scrollBy
    Object.defineProperty(list, 'clientWidth', { value: 640, configurable: true })
    Object.defineProperty(list, 'scrollWidth', { value: 1920, configurable: true })
    Object.defineProperty(list, 'scrollLeft', { value: 640, configurable: true })
    act(() => {
      list.dispatchEvent(new Event('scroll'))
    })
    await userEvent.click(screen.getByRole('button', { name: 'Scroll back' }))

    expect(scrollBy).toHaveBeenCalledWith({ left: -640, behavior: 'smooth' })
  })

  it('keeps the arrows out of the tab order, because the strip itself is already reachable', () => {
    // A keyboard reader scrolls the container with the arrow keys. Two extra stops per shelf, on a page with six
    // of them, is twelve stops that lead nowhere a reader could not already go.
    render(
      <Shelf label='New and updated' words={SHELF_WORDS}>
        <div>Delta</div>
      </Shelf>
    )

    for (const arrow of screen.getAllByRole('button')) {
      expect(arrow).toHaveAttribute('tabindex', '-1')
    }
  })

  it('takes the arrow labels as props, and has none of its own to fall back on', () => {
    render(
      <Shelf label='New and updated' words={{ previous: 'Reculer', next: 'Avancer' }}>
        <div>Delta</div>
      </Shelf>
    )

    expect(screen.getByRole('button', { name: 'Avancer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reculer' })).toBeInTheDocument()
  })

  /** The App Store's Apps tab leads with one hero card at a time, paged by the dots under it. */
  describe('with paging dots', () => {
    function renderPaged() {
      const view = render(
        <Shelf label='Featured' words={SHELF_WORDS} columns='shelf-cols-1' dots={dotsFor(3)}>
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
        </Shelf>
      )
      const list = listIn(view.container)
      Object.defineProperty(list, 'clientWidth', { value: 1000, configurable: true })
      Object.defineProperty(list, 'scrollWidth', { value: 3000, configurable: true })
      return { view, list }
    }

    it('draws one dot per card, under the strip on a pill of glass, with the first current', () => {
      const paged = renderPaged()
      const dots = paged.view.container.querySelector('[data-slot="shelf-dots"]') as HTMLElement

      expect(dots).toHaveClass('h-7', 'rounded-full', 'material-glass')
      // Under the cards at every width, never on them.
      expect(dots).not.toHaveClass('absolute')
      expect(dots).not.toHaveClass('hidden')
      expect(within(dots).getAllByRole('button')).toHaveLength(3)
      expect(within(dots).getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'true')
      expect(within(dots).getByRole('button', { name: 'Page 3' })).not.toHaveAttribute('aria-current')
    })

    it('shows no dots where every card is in view, and keeps their row, so nothing under them jumps', () => {
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(1000)
      const scroll = vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1000)
      const still = renderPaged()
      expect(still.view.container.querySelector('[data-slot="shelf-dots"]')).toHaveClass('invisible', 'h-7')
      still.view.unmount()

      scroll.mockReturnValue(3000)
      const paged = renderPaged()
      expect(paged.view.container.querySelector('[data-slot="shelf-dots"]')).not.toHaveClass('invisible')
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

    it('caps the dots at seven, and shrinks the one at an edge with more beyond it', () => {
      const view = render(
        <Shelf label='Featured' words={SHELF_WORDS} columns='shelf-cols-1' dots={dotsFor(12)}>
          {Array.from({ length: 12 }, (_, index) => (
            <div key={index}>Card {index + 1}</div>
          ))}
        </Shelf>
      )
      const list = view.container.querySelector('[data-slot="shelf-dots-list"]') as HTMLElement
      const discs = () => [...view.container.querySelectorAll('[data-slot="shelf-dot"] > span')]

      expect(list).toHaveClass('max-w-43', 'overflow-hidden')
      expect(within(list).getAllByRole('button')).toHaveLength(12)
      // On the first card the window is dots one to seven: the seventh shrinks, the first does not.
      expect(discs()[0]).toHaveClass('scale-100')
      expect(discs()[6]).toHaveClass('scale-60')

      const strip = listIn(view.container)
      Object.defineProperty(strip, 'clientWidth', { value: 1000, configurable: true })
      Object.defineProperty(strip, 'scrollWidth', { value: 12_000, configurable: true })
      Object.defineProperty(strip, 'scrollLeft', { value: 9000, configurable: true })
      act(() => {
        strip.dispatchEvent(new Event('scroll'))
      })
      // On the tenth card the window ends at the last dot: the sixth shrinks at its start, the twelfth does not.
      expect(discs()[5]).toHaveClass('scale-60')
      expect(discs()[11]).toHaveClass('scale-100')
    })

    it('tells its caller which card is current once the strip is at rest, and not one for each card it passes', () => {
      vi.useFakeTimers()
      const onPageChange = vi.fn<(index: number) => void>()
      const view = render(
        <Shelf
          label='Featured'
          words={SHELF_WORDS}
          columns='shelf-cols-1'
          dots={dotsFor(3)}
          onPageChange={onPageChange}
        >
          <div>One</div>
          <div>Two</div>
          <div>Three</div>
        </Shelf>
      )
      const list = listIn(view.container)
      Object.defineProperty(list, 'clientWidth', { value: 1000, configurable: true })
      Object.defineProperty(list, 'scrollWidth', { value: 3000, configurable: true })
      Object.defineProperty(list, 'scrollLeft', { value: 1000, configurable: true })

      act(() => {
        list.dispatchEvent(new Event('scroll'))
        vi.advanceTimersByTime(50)
      })
      Object.defineProperty(list, 'scrollLeft', { value: 2000, configurable: true })
      act(() => {
        list.dispatchEvent(new Event('scroll'))
        vi.advanceTimersByTime(50)
      })
      expect(onPageChange.mock.calls).toEqual([[0]])

      act(() => {
        vi.advanceTimersByTime(100)
      })
      expect(onPageChange.mock.calls).toEqual([[0], [2]])
      vi.useRealTimers()
    })

    it('lays out and paints nothing for a dot but its new size, because it lies on glass that moves with no strip', () => {
      const paged = renderPaged()
      const disc = paged.view.container.querySelector('[data-slot="shelf-dot"] > span')

      expect(disc).toHaveClass('transition-[scale]')
      expect(disc?.className).not.toMatch(/transition-\[[^\]]*(width|color)/)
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

    it('counts cards rather than screens where two stand side by side, and ends on the last', async () => {
      const paged = renderPaged()
      const cards = [...paged.list.children]
      for (const [index, card] of cards.entries()) {
        Object.defineProperty(card, 'offsetLeft', { value: 40 + index * 508, configurable: true })
      }
      Object.defineProperty(paged.list, 'scrollWidth', { value: 1508, configurable: true })
      const current = () => paged.view.container.querySelector('[aria-current="true"]')?.getAttribute('aria-label')

      Object.defineProperty(paged.list, 'scrollLeft', { value: 0, configurable: true })
      act(() => {
        paged.list.dispatchEvent(new Event('scroll'))
      })
      expect(current()).toBe('Page 1')

      // The second card is as far as the strip goes, with the third beside it.
      Object.defineProperty(paged.list, 'scrollLeft', { value: 508, configurable: true })
      act(() => {
        paged.list.dispatchEvent(new Event('scroll'))
      })
      expect(current()).toBe('Page 3')

      const scrollTo = vi.fn()
      paged.list.scrollTo = scrollTo
      await userEvent.click(screen.getByRole('button', { name: 'Page 2' }))
      expect(scrollTo).toHaveBeenCalledWith({ left: 508, behavior: 'smooth' })
    })

    it('answers a finger over 44px, though a dot is 7', () => {
      const paged = renderPaged()

      expect(paged.view.container.querySelector('[data-slot="shelf-dot"]')).toHaveClass(
        'relative',
        'h-6',
        'after:absolute',
        'after:-inset-y-2.5'
      )
      // The list clips what overflows it, so it holds the target in its own padding.
      expect(paged.view.container.querySelector('[data-slot="shelf-dots-list"]')).toHaveClass('-my-2.5', 'py-2.5')
    })

    it('draws no dots unless asked, and none for a single card', () => {
      const one = render(
        <Shelf label='Featured' words={SHELF_WORDS} columns='shelf-cols-1' dots={dotsFor(3)}>
          <div>Only</div>
        </Shelf>
      )
      expect(one.container.querySelector('[data-slot="shelf-dots"]')).toBeNull()
      one.unmount()

      const plain = render(
        <Shelf label='New and updated' words={SHELF_WORDS}>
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
      <Shelf label='New and updated' words={SHELF_WORDS}>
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
  describe("the columns — apps.apple.com's shelf-grid (§20.6)", () => {
    it('lays the columns out on the grid the caller names, in the rows it asks for, and snaps every child', () => {
      const view = render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2 lg:shelf-cols-5' rows={3}>
          <div>Delta</div>
        </Shelf>
      )
      const list = listIn(view.container)

      expect(list).toHaveClass(
        'grid',
        'grid-flow-col',
        'shelf-cols-2',
        'lg:shelf-cols-5',
        'shelf-rows-3',
        'gap-y-6',
        '*:snap-start'
      )
    })

    it('runs to the edges of the screen at every width, at rest in line with the content, and fades nowhere', () => {
      const view = render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )

      expect(listIn(view.container)).toHaveClass('bleed', '-my-3.75', 'py-3.75')
      expect(listIn(view.container).className).not.toMatch(/mask|(^| |:)-?(mx|px)-/)
    })

    it('pages by the cards in line with the content, and not by the edges beside them', async () => {
      const view = render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
          <div>Clip</div>
        </Shelf>
      )
      const list = listIn(view.container)
      const scrollBy = vi.fn()
      Object.assign(list, { scrollBy })
      list.style.paddingLeft = '230px'
      list.style.paddingRight = '230px'
      Object.defineProperty(list, 'clientWidth', { value: 1660, configurable: true })
      Object.defineProperty(list, 'scrollWidth', { value: 5000, configurable: true })
      act(() => {
        list.dispatchEvent(new Event('scroll'))
      })

      await userEvent.click(screen.getByRole('button', { name: 'Scroll forward' }))

      expect(scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: 1200 }))
    })

    it('scrolls with no scrollbar, snapping, smoothly unless motion is reduced', () => {
      const view = render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )

      expect(listIn(view.container)).toHaveClass(
        'no-scrollbar',
        'overflow-x-auto',
        'snap-x',
        'snap-mandatory',
        'scroll-smooth',
        'motion-reduce:scroll-auto'
      )
    })

    it("draws the App Store's paddles: 28 × 64, rounded at 6, 6px in from the column, on glass", () => {
      render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )
      const back = screen.getByRole('button', { name: 'Scroll back' })
      const forward = screen.getByRole('button', { name: 'Scroll forward' })

      for (const paddle of [back, forward]) {
        expect(paddle).toHaveClass(
          'hidden',
          'h-16',
          'w-7',
          'rounded-sm',
          // The cards scroll behind it.
          'material-bar',
          'top-1/2',
          '-translate-y-1/2'
        )
        // One at a time: given several, `not.toHaveClass` passes as long as a single one is missing.
        for (const gone of ['-left-9', '-right-9', 'shadow-md', 'bg-card/50']) {
          expect(paddle, gone).not.toHaveClass(gone)
        }
      }
      expect(back).toHaveClass('left-1.5')
      expect(forward).toHaveClass('right-1.5')
    })

    it('shows paddles only where there is a mouse', () => {
      render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )

      for (const paddle of screen.getAllByRole('button')) {
        expect(paddle).toHaveClass('hidden', 'desktop:flex')
        // An iPad on its side is wider than `lg`, so no width shows them either.
        expect(paddle.className).not.toMatch(/(?:phone|tablet|sm|md|lg|xl):flex/)
      }
    })

    it("keeps the paddles invisible until the pointer or focus is on the shelf, as the App Store's on-hover shelf does", () => {
      const view = render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
          <div>Dolphin</div>
        </Shelf>
      )

      expect(view.container.querySelector('[data-slot="shelf"]')).toHaveClass('group/shelf')
      for (const paddle of screen.getAllByRole('button')) {
        expect(paddle).toHaveClass(
          'scale-0',
          'group-hover/shelf:not-disabled:scale-100',
          'group-focus-within/shelf:not-disabled:scale-100',
          'focus-visible:scale-100'
        )
        // Opacity is never animated on glass: the frost goes out while it fades (redesign §4.2).
        expect(paddle.className).not.toMatch(/opacity/)
      }
    })

    it('takes a paddle away when there is nowhere to go that way, and brings it back when there is', () => {
      const view = render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
          <div>Dolphin</div>
        </Shelf>
      )
      const list = listIn(view.container)
      Object.defineProperty(list, 'clientWidth', { value: 500, configurable: true })
      Object.defineProperty(list, 'scrollWidth', { value: 1000, configurable: true })
      let scrollLeft = 0
      Object.defineProperty(list, 'scrollLeft', { get: () => scrollLeft, configurable: true })

      act(() => {
        list.dispatchEvent(new Event('scroll'))
      })
      expect(screen.getByRole('button', { name: 'Scroll back' })).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Scroll forward' })).toBeEnabled()
      expect(screen.getByRole('button', { name: 'Scroll back' })).toHaveClass('disabled:scale-0')

      scrollLeft = 500
      act(() => {
        list.dispatchEvent(new Event('scroll'))
      })
      expect(screen.getByRole('button', { name: 'Scroll back' })).toBeEnabled()
      expect(screen.getByRole('button', { name: 'Scroll forward' })).toBeDisabled()
    })

    it("gaps its columns by the App Store's 16px, and 20 from lg, unless the caller names a gap", () => {
      const view = render(
        <Shelf label='Top sources' words={SHELF_WORDS} columns='shelf-cols-2'>
          <div>Delta</div>
        </Shelf>
      )
      // 16 between columns on a phone and a tablet, 20 from lg.
      // A whole step: `shelf-gap-*` takes no other, and 2.5 of one drew no gap at all.
      expect(listIn(view.container)).toHaveClass('shelf-gap-4', 'lg:shelf-gap-5')

      const named = render(
        <Shelf label='Today' words={SHELF_WORDS} columns='shelf-cols-2' gap='shelf-gap-4'>
          <div>Delta</div>
        </Shelf>
      )
      expect(listIn(named.container)).toHaveClass('shelf-gap-4')
      expect(listIn(named.container)).not.toHaveClass('lg:shelf-gap-5')
    })

    it('stays a strip of the caller’s own widths when no columns are named', () => {
      const view = render(
        <Shelf label='Screenshots' words={SHELF_WORDS}>
          <div className='w-36'>One</div>
        </Shelf>
      )

      expect(listIn(view.container)).toHaveClass('flex')
      expect(listIn(view.container)).not.toHaveClass('grid')
    })
  })
})
