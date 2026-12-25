import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stripComments } from './helpers/css'

/**
 * What `:has()` may do here, and where.
 *
 * On 2026-12-25 one icon that finished loading restyled the whole of Apps: 1,440 elements, 162 ms on a phone's
 * processor, up to six times after a tap. No single rule cost that. A browser keeps one record of what any `:has()` can
 * change, so two rules in `button-group`, whose reach it could not tell, made every other rule's reach the page.
 *
 * A `:has()` that styles its own element is cheap. One that reaches others is listed below with why it may, and a new one
 * is measured before it joins: toggle an attribute on one picture, and count the elements in the trace's style pass.
 * What a component knows is an attribute or a class on the element that needs it, and `peer-*` reads the one before it.
 */

const root = join(import.meta.dirname, '../../../..')

const files = ['apps/web/app', 'apps/web/components', 'apps/web/modules', 'packages/ui/src'].flatMap((folder) =>
  readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name) && entry.name !== 'cn-tables.ts')
    .map((entry) => join(entry.parentPath, entry.name))
)

/** Every class with a `:has()` in it whose style falls on another element than the one that has. */
const reaching = (source: string): string[] =>
  (source.match(/[^\s'"`]*(?:has-|:has\()[^\s'"`]*/g) ?? []).filter(
    (name) =>
      /(?:^|:)(?:group|peer)-(?:not-)?has-/.test(name) ||
      /(?:^|:)in-\[[^\s]*:has\(/.test(name) ||
      /(?:^|:)has-.*\]?:(?:\*{1,2}:|\[&[^\]]*[ >~+_])/.test(name) ||
      /\[&[^\s]*:has\(/.test(name)
  )

const VENDORED = 'the registry’s own, narrow, and on no page with a list'

/** How many in each file, and why they may. */
const ALLOWED: Record<string, { count: number; why: string }> = {
  'apps/web/components/storefront/editorial-card.tsx': { count: 1, why: 'the icon shows once every picture is gone' },
  'apps/web/components/storefront/get-panel.tsx': { count: 2, why: 'undoes the registry’s own two on `item`' },
  'apps/web/components/storefront/offline-banner.tsx': { count: 1, why: 'the chrome cannot know the page has a bar' },
  'packages/ui/src/components/alert-dialog.tsx': { count: 1, why: VENDORED },
  'packages/ui/src/components/alert.tsx': { count: 1, why: VENDORED },
  'packages/ui/src/components/field.tsx': { count: 3, why: VENDORED },
  'packages/ui/src/components/input-group.tsx': { count: 6, why: VENDORED },
  'packages/ui/src/components/item.tsx': { count: 2, why: 'the registry’s own, and only an icon beside two lines' },
  'packages/ui/src/components/radio-group.tsx': { count: 2, why: VENDORED },
  'packages/ui/src/components/sidebar.tsx': { count: 1, why: VENDORED },
  'packages/ui/src/components/switch.tsx': { count: 3, why: VENDORED },
  'packages/ui/src/lib/overlay.ts': { count: 1, why: 'a popover at the root has only the page to ask' }
}

describe('a :has() that restyles another element', () => {
  it('is one of those listed, each with its reason', () => {
    const found = Object.fromEntries(
      files
        .map((file) => [relative(root, file), reaching(readFileSync(file, 'utf8')).length] as const)
        .filter(([, count]) => count > 0)
    )

    expect(found).toEqual(Object.fromEntries(Object.entries(ALLOWED).map(([file, { count }]) => [file, count])))
  })

  it('is in the stylesheet twice, and both only ask what is over the page', () => {
    const css = stripComments(readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8'))

    expect(css.match(/[^\s,{]*:has\([^)]*\)/g)).toEqual([
      ":root:has([data-slot='product-bar'])",
      ":root:has([data-slot$='-overlay'])"
    ])
  })

  it('is never how an icon that has loaded takes its initial away', () => {
    for (const name of ['app-icon', 'source-icon']) {
      const source = readFileSync(join(root, `apps/web/components/storefront/${name}.tsx`), 'utf8')

      expect(source, name).not.toContain('has-[')
    }
  })
})
