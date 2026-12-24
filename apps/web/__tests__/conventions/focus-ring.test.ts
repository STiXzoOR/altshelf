import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blockIn, stripComments } from './helpers/css'

/**
 * Where the keyboard is (redesign §7.9): every control that draws its own ring draws it in a whole colour. At 30 % the key
 * colour reaches 1.6:1 against the page, and WCAG 1.4.11 asks for 3. `token-contrast.test.ts` holds the whole one to that.
 */

const root = join(import.meta.dirname, '../../../..')

const files = ['apps/web/app', 'apps/web/components', 'apps/web/modules', 'packages/ui/src'].flatMap((folder) =>
  readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.tsx'))
    .map((entry) => join(entry.parentPath, entry.name))
)

/** Every class in a file that colours a ring, with its variants. */
const ringsIn = (file: string): string[] =>
  readFileSync(file, 'utf8').match(
    /[^\s'"`]*ring-(?:ring|sidebar-ring|white|primary|foreground|destructive)[^\s'"`]*/g
  ) ?? []

describe('the focus ring', () => {
  it('is a whole colour wherever a control shows its focus', () => {
    const faint = files.flatMap((file) =>
      ringsIn(file)
        .filter(
          (name) => !name.includes('invalid') && /focus-visible\]?:(?:after:)?ring-/.test(name) && /\/\d+$/.test(name)
        )
        .map((name) => `${relative(root, file)}: ${name}`)
    )

    expect(faint).toEqual([])
  })

  it('gives way to nothing: what an invalid field says of itself leaves the ring to the focus', () => {
    const covering = files.flatMap((file) =>
      ringsIn(file)
        .filter((name) => name.includes('invalid') && !name.includes('focus-visible'))
        .map((name) => `${relative(root, file)}: ${name}`)
    )

    expect(covering).toEqual([])
  })
})

describe('forced colours', () => {
  const forced = blockIn(
    stripComments(readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8')),
    '@media (forced-colors: active)'
  )

  it('show the focus as an outline, because they take every shadow away and a ring is one', () => {
    expect(blockIn(forced, ':focus-visible')).toMatch(/outline: 2px solid Highlight;/)
  })

  it('show it inside a control whose ring is inside, because what is around that one clips', () => {
    expect(blockIn(forced, "[class*='ring-inset']:focus-visible")).toMatch(/outline-offset: -2px;/)
  })

  it('leave no utility the last word: the rules are in no layer', () => {
    const css = stripComments(readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8'))
    const before = css.slice(0, css.indexOf('@media (forced-colors: active)'))

    expect(before.split('{').length).toBe(before.split('}').length)
  })

  it('tell what is on and what is chosen, which a ground says everywhere else', () => {
    for (const chosen of [
      "[data-slot='switch'][data-checked]",
      "[data-slot='segmented-item'][aria-pressed='true']",
      "[data-slot='segmented-item'][aria-current='page']",
      "[data-slot='tab-bar-tab'][aria-current='page']",
      "[data-slot='sidebar-menu-button'][data-active]"
    ]) {
      expect(forced).toContain(chosen)
    }
    expect(forced).toMatch(/background: Highlight;/)
    expect(forced).toMatch(/\[data-slot='switch-thumb'\][^{]*\{[^}]*background: ButtonText;/)
    expect(forced).toMatch(/\[data-slot='shelf-dot'\] > span[^{]*\{[^}]*background: ButtonText;/)
  })
})
