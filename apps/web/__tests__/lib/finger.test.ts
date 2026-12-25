import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { whenLifted } from '@/lib/finger'
import { whenIdle } from '@/lib/when-idle'

const touch = (type: string) => document.body.dispatchEvent(new Event(type, { bubbles: true }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestIdleCallback', undefined)
})
afterEach(() => {
  touch('scroll')
  vi.runAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('work that waits for the finger', () => {
  it('is done at once where there is none', () => {
    const draw = vi.fn()
    whenLifted(draw)

    expect(draw).toHaveBeenCalledOnce()
  })

  it('is done after the click, and not between the touch and it', () => {
    const draw = vi.fn()
    touch('touchstart')
    whenLifted(draw)
    touch('touchend')
    vi.advanceTimersByTime(50)
    expect(draw).not.toHaveBeenCalled()

    touch('click')
    expect(draw).not.toHaveBeenCalled()
    vi.advanceTimersByTime(0)
    expect(draw).toHaveBeenCalledOnce()
  })

  it.each(['touchend', 'touchcancel'])('is done three tenths of a second after a %s that no click follows', (type) => {
    const draw = vi.fn()
    touch('touchstart')
    whenLifted(draw)
    vi.advanceTimersByTime(3000)
    expect(draw).not.toHaveBeenCalled()

    touch(type)
    vi.advanceTimersByTime(150)
    expect(draw).not.toHaveBeenCalled()
    vi.advanceTimersByTime(150)
    expect(draw).toHaveBeenCalledOnce()
  })

  it('is done once the page scrolls, which no tap does', () => {
    const draw = vi.fn()
    touch('touchstart')
    whenLifted(draw)
    touch('scroll')
    vi.advanceTimersByTime(0)

    expect(draw).toHaveBeenCalledOnce()
  })

  it('waits for the next finger as well, where that comes within that', () => {
    const draw = vi.fn()
    touch('touchstart')
    whenLifted(draw)
    touch('touchend')
    vi.advanceTimersByTime(50)
    touch('touchstart')
    vi.advanceTimersByTime(500)

    expect(draw).not.toHaveBeenCalled()
  })

  it('is not done once it was taken back', () => {
    const draw = vi.fn()
    touch('touchstart')
    whenLifted(draw)()
    touch('click')
    vi.runAllTimers()

    expect(draw).not.toHaveBeenCalled()
  })

  it('is everything that waits for an idle moment, too', () => {
    const draw = vi.fn()
    whenIdle(draw)
    touch('touchstart')
    vi.advanceTimersByTime(2000)
    expect(draw).not.toHaveBeenCalled()

    touch('click')
    vi.advanceTimersByTime(0)
    expect(draw).toHaveBeenCalledOnce()
  })
})
