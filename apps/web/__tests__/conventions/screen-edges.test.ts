import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'
import { blockIn, stripComments } from './helpers/css'

/**
 * On an iPhone the page runs under the clock and under Safari's address bar, which float over it. Safari gives that up
 * and paints a flat strip there when it finds the wrong thing at an edge of the screen: an open popover, even an empty
 * one, or a fixed element whose own animation moves it. Only real Safari shows it, on an iPhone or in the simulator:
 * Chromium and Playwright's WebKit draw neither the strip nor what it replaces. So this reads the stylesheet, and a
 * failure here means a flat strip there (measured 2026-12-24, Task 61a). The popover is `toast.test.tsx`'s.
 */
const root = join(import.meta.dirname, '../../../..')
const css = stripComments(readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8'))

/** Every utility of ours that names an animation, with the animation's name. */
const animated = new Map(
  [...css.matchAll(/@utility ([\w-]+) \{/g)].flatMap((match) => {
    const name = match[1] ?? ''
    const animation = /(?<![\w-])animation:\s*([\w-]+)/.exec(blockIn(css, `@utility ${name}`))?.[1]
    return animation === undefined ? [] : [[name, animation] as const]
  })
)

/** The classes of every element of ours that is `fixed`, one list for each. */
const fixed = globSync(['apps/web/{app,components,modules}/**/*.tsx', 'packages/ui/src/**/*.tsx'], { cwd: root })
  .flatMap((file) => readFileSync(join(root, file), 'utf8').match(/(['"`])(?:(?!\1)[^\n])*\1/g) ?? [])
  .map((literal) => literal.slice(1, -1).split(/\s+/))
  .filter((classes) => classes.includes('fixed'))

describe('the edges of an iPhone’s screen', () => {
  it('has no fixed element whose own animation moves it', () => {
    // UI SDK makes the toasts' region fixed, so no class of ours says it.
    const names = ['toast-corner', ...fixed.flat()].flatMap((name) => animated.get(name) ?? [])

    expect(names).toEqual(expect.arrayContaining(['product-bar', 'toast-corner']))
    for (const name of new Set(names)) {
      expect(blockIn(css, `@keyframes ${name}`), name).not.toMatch(/(?<![\w-])(translate|transform|scale|rotate)\s*:/)
    }
  })
})
