import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { syncDesignMd } from '../../scripts/design-md'

const root = join(import.meta.dirname, '../../../..')
const paths = {
  cssPath: join(root, 'packages/ui/src/styles/globals.css'),
  designMdPath: join(root, 'DESIGN.md'),
  dtcgPath: join(root, 'packages/ui/tokens.dtcg.json'),
  brandCssPath: join(root, 'apps/web/public/brand.css')
}

const frontmatter = (body: string) => parse(body.slice(4, body.indexOf('\n---', 4)))

describe('design.md sync', () => {
  it('writes frontmatter with the name and every token group', () => {
    const meta = frontmatter(readFileSync(paths.designMdPath, 'utf8'))
    expect(meta.name).toBe('AltShelf')
    expect(meta.description).toBeTypeOf('string')
    for (const group of ['colors', 'typography', 'spacing', 'rounded']) {
      expect(meta, group).toHaveProperty(group)
    }
  })

  /**
   * §8.5 requires typography and radii in the published document, and both went empty when Task 2 declared the
   * radius scale in px and moved the fonts into `@theme`. Nothing caught it — `toHaveProperty` is satisfied by an
   * empty object — and the first sign was `design.md diff` reporting a regression in CI.
   */
  it('publishes the radius scale, not an empty section', () => {
    const meta = frontmatter(readFileSync(paths.designMdPath, 'utf8'))

    // The App Store's six radii (ADR 0042, spec §20.3) and Luma's three above them (redesign §4.2): a menu's 28, a
    // card's 32 and the iPhone sheet's 38. All are literals in `@theme`. The icon mask is a ratio, not a length a reader can be handed.
    expect(Object.entries(meta.rounded as Record<string, string>)).toEqual([
      ['xs', '4px'],
      ['sm', '6px'],
      ['md', '9px'],
      ['lg', '12px'],
      ['xl', '17px'],
      ['2xl', '24px'],
      ['3xl', '28px'],
      ['4xl', '32px'],
      ['5xl', '38px']
    ])
  })

  it('publishes the font stacks, not an empty section', () => {
    const meta = frontmatter(readFileSync(paths.designMdPath, 'utf8'))
    const fonts = meta.typography as Record<string, { fontFamily: string }>

    expect(Object.keys(fonts)).toEqual(['sans', 'wordmark'])
    expect(fonts.sans?.fontFamily).toContain('system-ui')
  })

  it('publishes the publisher-colour pair, so an on-brand page elsewhere can paint a tint', () => {
    // ADR 0040: `--tint` and `--tint-foreground` are the one way a publisher's colour reaches a page, and the
    // published document is what a page built without this repository reads. Their defaults are the key colour pair.
    const meta = frontmatter(readFileSync(paths.designMdPath, 'utf8'))
    const colors = meta.colors as Record<string, string>

    expect(colors['tint']).toBe(colors['primary'])
    expect(colors['tint-foreground']).toBe(colors['primary-foreground'])
  })

  it('takes every colour from globals.css and never from anywhere else', () => {
    const css = readFileSync(paths.cssPath, 'utf8')
    const meta = frontmatter(readFileSync(paths.designMdPath, 'utf8'))
    for (const [name, value] of Object.entries(meta.colors as Record<string, string>)) {
      expect(css, name).toContain(String(value))
    }
  })

  it('is committed exactly as the generator produces it', async () => {
    const before = {
      design: readFileSync(paths.designMdPath, 'utf8'),
      dtcg: readFileSync(paths.dtcgPath, 'utf8'),
      brand: readFileSync(paths.brandCssPath, 'utf8')
    }
    const result = await syncDesignMd(paths)
    expect(result.changed, 'run `pnpm design:sync` and commit the result').toEqual([])
    expect(readFileSync(paths.designMdPath, 'utf8')).toBe(before.design)
    expect(readFileSync(paths.dtcgPath, 'utf8')).toBe(before.dtcg)
    expect(readFileSync(paths.brandCssPath, 'utf8')).toBe(before.brand)
  })

  it('keeps the hand-written body when the frontmatter is regenerated', async () => {
    const body = readFileSync(paths.designMdPath, 'utf8')
    for (const heading of ['## Overview', '## Colors', '## Typography', '## Layout', '## Anti-patterns']) {
      expect(body, heading).toContain(heading)
    }
    await syncDesignMd(paths)
    expect(readFileSync(paths.designMdPath, 'utf8')).toContain('## Anti-patterns')
  })

  it('emits both schemes into brand.css', () => {
    const brand = readFileSync(paths.brandCssPath, 'utf8')
    expect(brand).toContain(':root')
    expect(brand).toContain('.dark')
  })

  // The dark scheme has no home in the frontmatter — the format has no theme modes — so it must reach the
  // published stylesheet, or a maintainer deploying single-source mode gets a light-only site. Only colours are
  // paired: --radius is scheme-independent and is deliberately declared once.
  it('gives every light colour token a dark counterpart', () => {
    const brand = readFileSync(paths.brandCssPath, 'utf8')
    const colours = (declarations: string) =>
      [...declarations.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)]
        .filter(([, , value]) => /oklch|rgb|hsl|#/.test(value ?? ''))
        .map(([, name]) => name)
        .toSorted()
    const [, light, dark] = brand.match(/:root \{([^}]*)\}[\s\S]*?\.dark \{([^}]*)\}/) ?? []
    expect(light, 'brand.css must declare :root and .dark').toBeTypeOf('string')
    expect(colours(light ?? '').length).toBeGreaterThan(20)
    expect(colours(dark ?? '')).toEqual(colours(light ?? ''))
  })
})
