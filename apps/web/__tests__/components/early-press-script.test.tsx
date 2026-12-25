import * as React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { runInThisContext } from 'node:vm'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { EARLY_PRESS_SOURCE } from '@/components/early-press-script'

/**
 * React itself hydrates here, because it is what the script has to get on with: it marks an element as its own while it
 * still waits for something beside it, and stops every click until then.
 */
const heard: string[] = []
const wait = (milliseconds: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds)
  })

let come: Promise<unknown> | undefined
const comes = (): Promise<unknown> => (come ??= wait(400))
/** What is beside the button, whose script is late in the browser. */
function Late() {
  if (isHydrating) {
    React.use(comes())
  }
  return <p>late</p>
}
let isHydrating = false

const say = (what: string) => (event: React.MouseEvent) => {
  event.preventDefault()
  heard.push(what)
}

function Page() {
  return (
    <>
      <button type='button' onClick={say('get')}>
        <span id='word'>Get</span>
      </button>
      <button type='button' id='store' onClick={say('store')}>
        All
      </button>
      <a id='apps' href='/apps' onClick={say('apps')}>
        Apps
      </a>
      <form>
        <button type='submit' id='send' onClick={say('send')}>
          Send
        </button>
      </form>
      <Late />
    </>
  )
}

let box: HTMLElement
let leave: () => void
const element = (id: string) => box.querySelector<HTMLElement>(`#${id}`)!

function hydrate(): void {
  isHydrating = true
  const root = hydrateRoot(box, <Page />)
  leave = () => root.unmount()
}

/** A finger's press, and whether the browser would have followed it by itself. */
function press(id: string): boolean {
  const target = element(id)
  const click = new MouseEvent('click', { bubbles: true, cancelable: true })
  // The browser looks at both once every listener has had its turn.
  target.dispatchEvent(click)
  return target.closest('a')?.hasAttribute('href') === true && !click.defaultPrevented
}

beforeAll(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false)
  runInThisContext(EARLY_PRESS_SOURCE)
})
afterAll(() => vi.unstubAllGlobals())
beforeEach(() => {
  heard.length = 0
  isHydrating = false
  come = undefined
  leave = () => {}
  box = document.createElement('div')
  box.innerHTML = renderToString(<Page />)
  document.body.append(box)
})
afterEach(() => {
  // A press nobody took is not the next test's.
  document.body.click()
  leave()
  box.remove()
})

describe('a press before the page listens', () => {
  it('counts once the page does, and counts once', async () => {
    press('word')
    await wait(60)
    hydrate()
    await wait(200)
    expect(heard).toEqual([])
    await wait(500)
    expect(heard).toEqual(['get'])
    await wait(300)
    expect(heard).toEqual(['get'])
  })

  it('counts as well while React hydrates, and stops every click', async () => {
    hydrate()
    await wait(100)
    press('word')
    await wait(700)

    expect(heard).toEqual(['get'])
  })

  it('is the last one where there were several', async () => {
    press('word')
    press('store')
    hydrate()
    await wait(700)

    expect(heard).toEqual(['store'])
  })

  it('is taken back by a press on nothing at all', async () => {
    press('word')
    document.body.click()
    hydrate()
    await wait(700)

    expect(heard).toEqual([])
  })

  it('on a link does not load the site anew, before React and while it hydrates', async () => {
    expect(press('apps')).toBe(false)
    hydrate()
    await wait(100)
    expect(press('apps')).toBe(false)
    await wait(10)
    expect(element('apps')).toHaveAttribute('href', '/apps')
    await wait(700)

    expect(heard).toEqual(['apps'])
    expect(element('apps')).toHaveAttribute('href', '/apps')
  })

  it('sends no form a second time', async () => {
    const isSent = vi.fn((event: Event) => event.preventDefault())
    box.querySelector('form')?.addEventListener('submit', isSent)
    press('send')
    hydrate()
    await wait(700)

    expect(isSent).toHaveBeenCalledOnce()
    expect(heard).toEqual([])
  })
})

describe('a press once the page listens', () => {
  it('is left alone, on a button and on a link', async () => {
    hydrate()
    await wait(700)
    press('word')
    press('apps')
    await wait(200)

    expect(heard).toEqual(['get', 'apps'])
  })

  it('leaves the focus on a link that has it', async () => {
    hydrate()
    await wait(700)
    const link = element('apps')
    // A browser takes the focus off a link that loses its address, and does not give it back. jsdom does neither.
    link.removeAttribute = function (name) {
      Element.prototype.removeAttribute.call(this, name)
      this.blur()
    }
    link.focus()
    press('apps')

    expect(heard).toEqual(['apps'])
    expect(document.activeElement).toBe(link)
  })
})
