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

  /**
   * What Safari paints above the page while the page is at its top is the body's colour, so that is the colour of the
   * header or the wash. One property carries it.
   */
  it('takes the colour above the page from one property, and gives it back to the ground as the page scrolls', () => {
    const body = blockIn(css, '@utility page-edge')
    const frames = blockIn(css, '@keyframes page-top')

    expect(frames.replaceAll(/\s+/g, ' ').trim()).toBe(
      'from { background-color: var(--page-top, var(--background)); } to { background-color: var(--background); }'
    )
    expect(body).toContain('animation: page-top linear both;')
    expect(body).toContain('animation-timeline: scroll(root);')
    // As the header leaves and not before: an iPad's toolbar is this colour, over the header, until then.
    expect(body).toContain('animation-range: 250px 330px;')
    // Nothing else colours the body, and `html` stays bare, or the body's colour would not reach the screen's edges.
    expect(css.match(/(?<![\w-])background: var\(--background\);/g)).toHaveLength(1)
    expect(css).not.toMatch(/(^|\s)html \{[^}]*background/)
    expect([...css.matchAll(/--page-top\b/g)]).toHaveLength(1)
  })

  it('has a ground of its own under the content of every page, so nothing on the page is tinted', () => {
    for (const chrome of ['hub', 'storefront']) {
      const source = readFileSync(join(root, `apps/web/modules/${chrome}/chrome.tsx`), 'utf8')
      expect(source).toMatch(new RegExp(`data-slot='${chrome}-chrome' className='[^']*\\bbg-background\\b`))
    }
  })
})
