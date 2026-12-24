import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blockIn, stripComments } from './helpers/css'

/**
 * On an iPhone the page runs under the clock and under Safari's address bar, which float over it. Safari gives that up
 * and paints a flat strip there when it finds the wrong thing at an edge of the screen: an open popover, even an empty
 * one, or a fixed element that an animation moves, itself or what is in it. Only real Safari shows it, on an iPhone or in the simulator:
 * Chromium and Playwright's WebKit draw neither the strip nor what it replaces. So this reads the stylesheet, and a
 * failure here means a flat strip there (measured 2026-12-24, Task 61a). The popover is `toast.test.tsx`'s.
 */
const root = join(import.meta.dirname, '../../../..')
const css = stripComments(readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8'))

/** The keyframes of ours that move what they are on. */
const moving = [...css.matchAll(/@keyframes ([\w-]+) \{/g)]
  .map((match) => match[1] ?? '')
  .filter((name) => /(?<![\w-])(translate|transform|scale|rotate)\s*:/.test(blockIn(css, `@keyframes ${name}`)))

describe('the edges of an iPhone’s screen', () => {
  /**
   * None at all, so that it does not matter where or how a class is written. Whoever needs one has to look at its
   * element in Safari first, and name it here if it is nowhere near a fixed element at an edge.
   */
  it('has no keyframes of ours that move anything but the picture of a page', () => {
    // Task 38a, 2026-12-24. Still to be looked at in Safari: until it has been, these two are here on trust.
    expect(moving).toEqual(['page-push', 'page-back'])
  })

  it('moves only the picture of a page with them, and no element', () => {
    const users = [...css.matchAll(/([^{}]+)\{[^{}]*\banimation(?:-name)?:[^;{}]*\bpage-(?:push|back)\b/g)].flatMap(
      (match) => (match[1] ?? '').split(',').map((selector) => selector.trim())
    )

    expect(users).toHaveLength(4)
    for (const selector of users) {
      expect(selector).toMatch(/::view-transition-new\((?:\.page|\.app-icon)\)(?::only-child)?$/)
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
