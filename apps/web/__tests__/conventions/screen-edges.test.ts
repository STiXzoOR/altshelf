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

/** The keyframes of ours that move what they are on. */
const moving = [...css.matchAll(/@keyframes ([\w-]+) \{/g)]
  .map((match) => match[1] ?? '')
  .filter((name) => /(?<![\w-])(translate|transform|scale|rotate)\s*:/.test(blockIn(css, `@keyframes ${name}`)))

/** The rules of ours that run one of those, however the animation is written. */
const movers = [...css.matchAll(/@utility ([\w-]+) \{/g)]
  .map((match) => match[1] ?? '')
  .filter((name) =>
    [...blockIn(css, `@utility ${name}`).matchAll(/(?<![\w-])animation(?:-name)?:([^;]+);/g)].some((match) =>
      (match[1] ?? '').split(/[\s,]+/).some((word) => moving.includes(word))
    )
  )

/**
 * What may move, and the one file that may say so. A name is added only once its element has been looked at and is not
 * `fixed` itself. `product-bar.test.tsx` has the first one's.
 */
const MAY_MOVE: Readonly<Record<string, string>> = {
  'product-bar-pane': 'apps/web/components/storefront/product-bar.tsx'
}

const sources = globSync(['apps/web/{app,components,modules,lib}/**/*.{ts,tsx}', 'packages/ui/src/**/*.{ts,tsx}'], {
  cwd: root
})

describe('the edges of an iPhone’s screen', () => {
  it('has nothing that moves by an animation of ours but what has been looked at', () => {
    expect(movers).toEqual(Object.keys(MAY_MOVE))
    // An animation that moves is a utility's, where the line above sees it, and nobody else's.
    const runs = [...css.matchAll(/(?<![\w-])animation(?:-name)?:([^;]+);/g)].flatMap((match) =>
      (match[1] ?? '').split(/[\s,]+/).filter((word) => moving.includes(word))
    )
    expect(runs).toHaveLength(movers.length)
  })

  it('uses each of those in its one place', () => {
    for (const name of new Set([...moving, ...movers])) {
      const users = sources.filter((file) =>
        new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(
          readFileSync(join(root, file), 'utf8').replaceAll(/data-slot='[^']*'/g, '')
        )
      )
      expect(users, name).toEqual([MAY_MOVE[name]])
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
    // A page that ends sooner is on its ground by its end, which is the body's colour too.
    expect(body).toContain('animation-range: min(250px, 75%) min(330px, 100%);')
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
