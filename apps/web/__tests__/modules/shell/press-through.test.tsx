import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PressThrough } from '@/modules/shell/press-through'
import { render } from '../../helpers/render'

/**
 * A press while one page slides over another. The browser gives it to the document and to nothing on the page, so this
 * hands it on. jsdom has no view transitions: a running one is an animation on their pseudo-element, as a browser
 * lists it. `motion.spec.ts` presses in a real one.
 */
const page = document.documentElement
const finish = vi.fn<() => void>()
let running: unknown[] = []
let under: Element = page

beforeEach(() => {
  running = [{ effect: { pseudoElement: '::view-transition-new(root)' }, finish }]
  vi.stubGlobal('requestAnimationFrame', (then: FrameRequestCallback) => setTimeout(() => then(0), 0))
  Object.assign(page, { getAnimations: () => running })
  Object.assign(document, { elementFromPoint: () => under })
})

afterEach(() => {
  vi.unstubAllGlobals()
  finish.mockReset()
  Reflect.deleteProperty(page, 'getAnimations')
  Reflect.deleteProperty(document, 'elementFromPoint')
})

function show() {
  const pressed = vi.fn<() => void>()
  render(
    <>
      <PressThrough />
      <button type='button' onClick={pressed}>
        <span>Games</span>
      </button>
    </>
  )
  under = screen.getByText('Games')
  return pressed
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)))

describe('press-through', () => {
  it('ends the transition, and gives the press to what is under it', async () => {
    const pressed = show()
    fireEvent.pointerDown(page, { clientX: 10, clientY: 10 })
    expect(finish).toHaveBeenCalledOnce()
    fireEvent.pointerUp(page, { clientX: 11, clientY: 10 })
    await settle()

    expect(pressed).toHaveBeenCalledOnce()
  })

  it('waits for the page to come back under the finger', async () => {
    const pressed = show()
    const button = under
    under = page
    fireEvent.pointerDown(page, { clientX: 10, clientY: 10 })
    fireEvent.pointerUp(page, { clientX: 10, clientY: 10 })
    setTimeout(() => {
      under = button
    }, 5)
    await settle()

    expect(pressed).toHaveBeenCalledOnce()
  })

  it('leaves a drag to be a scroll', async () => {
    const pressed = show()
    fireEvent.pointerDown(page, { clientX: 10, clientY: 10 })
    fireEvent.pointerUp(page, { clientX: 10, clientY: 60 })
    fireEvent.pointerDown(page, { clientX: 10, clientY: 10 })
    fireEvent.pointerCancel(page)
    fireEvent.pointerUp(page, { clientX: 10, clientY: 10 })
    await settle()

    expect(pressed).not.toHaveBeenCalled()
  })

  it('does nothing when no transition runs', async () => {
    const pressed = show()
    running = [{ effect: { pseudoElement: null }, finish }]
    fireEvent.pointerDown(page, { clientX: 10, clientY: 10 })
    fireEvent.pointerUp(page, { clientX: 10, clientY: 10 })
    await settle()

    expect(finish).not.toHaveBeenCalled()
    expect(pressed).not.toHaveBeenCalled()
  })

  it('leaves every other press alone', async () => {
    const pressed = show()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Games' }))

    expect(finish).not.toHaveBeenCalled()
    expect(pressed).toHaveBeenCalledOnce()
  })
})
