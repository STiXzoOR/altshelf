import { runInThisContext } from 'node:vm'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { EARLY_PRESS_SOURCE } from '@/components/early-press-script'

/** What React leaves on an element once it listens to it. */
const hydrate = (element: Element) => Object.assign(element, { __reactProps$test: {} })

const presses: string[] = []
const button = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!

const press = (id: string) => button(id).click()

beforeAll(() => {
  runInThisContext(EARLY_PRESS_SOURCE)
})

beforeEach(() => {
  vi.useFakeTimers()
  document.body.innerHTML = `<button id='get'><span id='word'>Get</span></button><button id='store'>All</button>
    <a id='link' href='#x'>Apps</a><button id='off' disabled>Off</button>`
  presses.length = 0
})
afterEach(() => {
  vi.useRealTimers()
})

/** React's half: it hears what comes once it listens. */
function listen(id: string): void {
  hydrate(button(id))
  button(id).addEventListener('click', () => presses.push(id))
}

describe('a press before the page listens', () => {
  it('counts once the button does, and counts once', () => {
    press('word')
    vi.advanceTimersByTime(500)
    expect(presses).toEqual([])

    listen('get')
    vi.advanceTimersByTime(200)
    expect(presses).toEqual(['get'])
    vi.advanceTimersByTime(5000)
    expect(presses).toEqual(['get'])
  })

  it('is the last one where there were several', () => {
    press('get')
    press('store')
    listen('get')
    listen('store')
    vi.advanceTimersByTime(200)

    expect(presses).toEqual(['store'])
  })

  it('is left alone where the page heard it itself', () => {
    button('get').addEventListener('click', () => hydrate(button('get')))
    press('get')
    button('get').addEventListener('click', () => presses.push('get'))
    vi.advanceTimersByTime(5000)

    expect(presses).toEqual([])
  })

  it('is given up after five seconds, when the reader no longer expects it', () => {
    press('get')
    vi.advanceTimersByTime(5100)
    listen('get')
    vi.advanceTimersByTime(1000)

    expect(presses).toEqual([])
  })

  it('is not held for a link, which the browser follows by itself', () => {
    press('link')
    listen('link')
    vi.advanceTimersByTime(1000)

    expect(presses).toEqual([])
  })
})
