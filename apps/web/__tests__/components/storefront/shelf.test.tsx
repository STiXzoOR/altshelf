import { screen } from '@testing-library/react'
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

  it('has no axe violations', async () => {
    const view = render(
      <Shelf label='New and updated'>
        <div>Delta</div>
      </Shelf>
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
