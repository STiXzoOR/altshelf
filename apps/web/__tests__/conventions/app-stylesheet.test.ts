import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stripComments } from './helpers/css'

/**
 * The app's own stylesheet, as fixed by spec §8.3.
 *
 * It exists for one line. Tailwind decides layer precedence from the order it first sees the layers named, so a
 * sheet that lets it infer them gets an order that depends on import order — and component classes start losing to
 * utilities in ways that look random from the screen. The bare `@layer` statement pins it, and CSS only permits one
 * before `@import`, which is why the order of the two matters as much as their presence.
 */
const root = join(import.meta.dirname, '../../../..')
const css = readFileSync(join(root, 'apps/web/styles/globals.css'), 'utf8')
const declarations = stripComments(css).trim()

describe('the app stylesheet', () => {
  it('opens with the bare layer statement, before anything else', () => {
    expect(declarations.split('\n')[0]).toBe('@layer theme, base, components, utilities;')
  })

  it('names the layers in Tailwind 4 order, so utilities still win', () => {
    const statement = /@layer ([^;{]+);/.exec(declarations)?.[1] ?? ''
    expect(statement.split(',').map((name) => name.trim())).toEqual(['theme', 'base', 'components', 'utilities'])
  })

  it('imports the token stylesheet after the statement and nothing before it', () => {
    const layer = declarations.indexOf('@layer')
    const imports = [...declarations.matchAll(/@import\s+'([^']+)';/g)].map((match) => match[1] ?? '')

    expect(imports).toEqual(['@altshelf/ui/styles/globals.css'])
    expect(layer).toBeLessThan(declarations.indexOf('@import'))
  })

  it('hides a row the chosen store cannot install, in the document rather than in JavaScript', () => {
    // §7.3's other half. The attributes have been on the rows since Part B; without this they said nothing.
    for (const store of ['pal', 'classic', 'sidestore']) {
      expect(declarations).toContain(`html[data-store='${store}'] [data-stores]:not([data-stores~='${store}'])`)
    }
  })

  it('tells Tailwind where every tree of classes is, including the package it imports', () => {
    // Against the raw file rather than `declarations`: a source glob contains `/*` and `*/` inside its quotes —
    // `'./**\u002f*.{ts,tsx}'` — and the comment stripper, which only has to be right about token declarations,
    // takes that for a comment and eats the rest of the block.
    //
    // Tailwind skips `node_modules`, which is how a workspace dependency is reached. Without the last of these
    // the primitives build without any class that appears only in them, silently and only in the application.
    for (const tree of [
      './**/*.{ts,tsx}',
      '../app/**/*.{ts,tsx}',
      '../components/**/*.{ts,tsx}',
      '../hooks/**/*.{ts,tsx}',
      '../lib/**/*.{ts,tsx}',
      '../modules/**/*.{ts,tsx}',
      '../.storybook/**/*.{ts,tsx}',
      '../../../packages/ui/src/components/**/*.{ts,tsx}'
    ]) {
      expect(css, tree).toContain(`@source '${tree}';`)
    }
  })

  it('declares them after the import, so Tailwind is loaded before it is pointed anywhere', () => {
    expect(css.indexOf('@source')).toBeGreaterThan(css.indexOf('@import'))
  })

  it('defines no token of its own', () => {
    // §8.3 and constraint 10: `packages/ui/src/styles/globals.css` is the only definition of a design token.
    expect(declarations).not.toMatch(/^\s*--[a-z-]+:/m)
  })
})

describe('the scheme the document boots in', () => {
  const tokens = readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8')

  it('is declared for both schemes, so form controls and scrollbars match the page', () => {
    // §7.3. Without it a dark page renders a light scrollbar and a light date picker, which no class can fix.
    expect(tokens).toMatch(/:root\s*\{[^}]*color-scheme:\s*light/)
    expect(tokens).toMatch(/\.dark\s*\{[^}]*color-scheme:\s*dark/)
  })
})
