/// <reference lib="dom" />
import { vi } from 'vitest'

/** The screen a stub answers for. */
export interface StubScreen {
  width: number
  /** 900 where a test does not care: tall enough to be no phone on its side. */
  height?: number
  /** A finger and no mouse. Without it the screen has a mouse, which hovers and points finely. */
  hasTouch?: boolean
}

const COMPARE: Record<string, (size: number, bound: number) => boolean> = {
  '>=': (size, bound) => size >= bound,
  '<=': (size, bound) => size <= bound,
  '>': (size, bound) => size > bound,
  '<': (size, bound) => size < bound
}

/** One feature of a query, in either spelling of a size. What the stub knows nothing about is false. */
function answer(feature: string, screen: Required<StubScreen>): boolean {
  const range = /^\(\s*(width|height)\s*(>=|<=|>|<)\s*([\d.]+)px\s*\)$/.exec(feature)
  if (range !== null) {
    return COMPARE[range[2]!]!(range[1] === 'width' ? screen.width : screen.height, Number(range[3]))
  }

  const bound = /^\(\s*(min|max)-(width|height):\s*([\d.]+)px\s*\)$/.exec(feature)
  if (bound !== null) {
    return COMPARE[bound[1] === 'min' ? '>=' : '<=']!(
      bound[2] === 'width' ? screen.width : screen.height,
      Number(bound[3])
    )
  }

  if (/^\((any-)?(hover: hover|pointer: fine)\)$/.test(feature)) {
    return !screen.hasTouch
  }

  return /^\((any-)?(hover: none|pointer: coarse)\)$/.test(feature) && screen.hasTouch
}

/** A query's features answered, then its `not`, `and`, `or` and brackets worked away until one digit is left. */
function matches(query: string, screen: Required<StubScreen>): boolean {
  let expression = query.replaceAll(/\([^()]*\)/g, (feature) => (answer(feature, screen) ? '1' : '0'))
  let before = ''

  while (expression !== before) {
    before = expression
    expression = expression
      .replaceAll(/\(\s*([01])\s*\)/g, '$1')
      .replaceAll(/\bnot ([01])/g, (_, digit: string) => (digit === '1' ? '0' : '1'))
      .replaceAll(/\b([01]) and ([01])\b/g, (_, left: string, right: string) => (left + right === '11' ? '1' : '0'))
      .replaceAll(/\b([01]) or ([01])\b/g, (_, left: string, right: string) => (left + right === '00' ? '0' : '1'))
  }

  return expression.trim() === '1'
}

const complete = (screen: StubScreen): Required<StubScreen> => ({ height: 900, hasTouch: false, ...screen })

/**
 * A `matchMedia` for one screen, which jsdom ships none of.
 *
 * A stub that says yes to everything is a trap: `(pointer: coarse)` then matches on a desktop, and every primitive goes
 * into touch mode, which looks like a bug of the primitive's. So a feature it does not know is answered `false`, as a
 * browser with no preferences set would.
 *
 * It returns what turns the screen into another one, for a window that is resized or a phone on its side.
 */
export function stubScreen(screen: StubScreen): (next: StubScreen) => void {
  const listeners = new Set<() => void>()
  let whole = complete(screen)

  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() {
      return matches(query, whole)
    },
    media: query,
    onchange: null,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
    dispatchEvent: vi.fn(),
    // The old pair, which `useMediaQuery` takes where it finds it.
    addListener: (listener: () => void) => listeners.add(listener),
    removeListener: (listener: () => void) => listeners.delete(listener)
  }))

  return (next) => {
    whole = complete(next)
    for (const listener of listeners) {
      listener()
    }
  }
}
