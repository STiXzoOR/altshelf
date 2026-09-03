import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stripComments } from './helpers/css'

/**
 * The shape of `packages/ui/src/styles/globals.css`, as fixed by spec §8.3.
 *
 * Two things here are load-bearing in a way that fails quietly rather than loudly, which is why they are pinned:
 * the import order, because `shadcn/tailwind.css` declares the `data-*` custom variants every Base UI component
 * styles itself with; and the scope of the pointer rule, because widening it is a one-word edit that no reviewer
 * would notice and that changes the cursor on every link and every run of text.
 *
 * The plan called this file `pointer-rule.test.ts`. It covers both, so it is named for the file it guards.
 */

const root = join(import.meta.dirname, '../../../..')
const stylesheet = join(root, 'packages/ui/src/styles/globals.css')
const css = readFileSync(stylesheet, 'utf8')

/** Comment text mentions these rules by name, so every count below runs over real declarations. */
const declarations = stripComments(css)

describe('import order', () => {
  it('is tailwindcss, then tw-animate-css, then shadcn/tailwind.css, with nothing between them', () => {
    const imports = [...css.matchAll(/^@import\s+'([^']+)';/gm)].map((match) => match[1] ?? '')

    expect(imports).toEqual(['tailwindcss', 'tw-animate-css', 'shadcn/tailwind.css'])
  })

  it('declares the dark variant after the imports and before the tokens', () => {
    const variant = css.indexOf('@custom-variant dark')
    const lastImport = css.lastIndexOf('@import')
    const root_ = css.indexOf(':root {')

    expect(variant).toBeGreaterThan(lastImport)
    expect(variant).toBeLessThan(root_)
  })

  it('orders the blocks :root, .dark, @theme, @theme inline, @layer base', () => {
    const positions = {
      ':root': css.indexOf(':root {'),
      '.dark': css.indexOf('.dark {'),
      '@theme': css.indexOf('@theme {'),
      '@theme inline': css.indexOf('@theme inline {'),
      '@layer base': css.indexOf('@layer base {')
    }

    for (const [name, position] of Object.entries(positions)) {
      expect(position, `${name} is missing`).toBeGreaterThan(-1)
    }

    expect(Object.values(positions)).toEqual(Object.values(positions).sort((a, b) => a - b))
  })
})

describe('the pointer rule', () => {
  it('is scoped to enabled buttons and nothing else', () => {
    expect(css).toContain("button:not(:disabled),\n[role='button']:not(:disabled) {\n  cursor: pointer;\n}")
  })

  it('appears exactly once', () => {
    expect([...declarations.matchAll(/cursor:\s*pointer/g)]).toHaveLength(1)
  })

  it('is not applied to anchors, or to everything', () => {
    // An anchor already shows a pointer in every browser; declaring it again is how `a { cursor: pointer }` creeps
    // in and starts overriding the disabled-button case.
    const offenders = [...declarations.matchAll(/([^{}]+)\{[^{}]*cursor:\s*pointer[^{}]*\}/g)].map((match) =>
      (match[1] ?? '').trim()
    )

    for (const selector of offenders) {
      expect(selector).not.toMatch(/(^|,)\s*\*/)
      expect(selector).not.toMatch(/(^|,)\s*a\b/)
      expect(selector).toContain(':not(:disabled)')
    }
  })
})

describe('what the stylesheet must not contain', () => {
  it('has no light-dark(), which §8.3 replaced with :root and .dark pairs', () => {
    // The Astro sheet used it for nearly every colour. It resolves off `color-scheme` rather than the class
    // next-themes sets, so a single survivor reads the wrong scheme and nothing else on the page does.
    expect(declarations).not.toMatch(/light-dark\(/)
  })

  it('has no arbitrary pixel radius outside the declared scale', () => {
    const scale = new Set(['5px', '9px', '12px', '17px', '24px', '1000px'])
    const radii = [...declarations.matchAll(/--radius[a-z-]*:\s*([^;]+);/g)].map((match) => (match[1] ?? '').trim())

    for (const value of radii) {
      expect(scale.has(value), `${value} is not on the measured radius scale`).toBe(true)
    }
  })
})
