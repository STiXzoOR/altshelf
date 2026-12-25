/**
 * Generates the machine-readable half of the design system from the one place tokens are defined.
 *
 * `src/styles/globals.css` is canonical (spec §8.3). This script reads it and rewrites three generated artefacts:
 *
 *   - the YAML frontmatter of the root `DESIGN.md`, leaving its hand-written body byte-for-byte alone
 *   - `packages/ui/tokens.dtcg.json`, produced by `design.md export --format dtcg` so the tool owns that format
 *   - `apps/web/public/brand.css`, a standalone stylesheet of both schemes, published beside the design document
 *
 * Running it twice changes nothing. A test asserts the committed files equal what this produces, so the document
 * and the stylesheet cannot drift apart. Never hand-edit the frontmatter — run `pnpm design:sync`.
 *
 * The iOS measurements from the design pass — both type scales, the measured gutters, component anatomy — are
 * milestone 4's deliverable. This script emits only what `globals.css` actually declares. It does not invent values.
 */
import { execFile } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'
import { promisify } from 'node:util'
import { stringify } from 'yaml'

const run = promisify(execFile)

export interface SyncPaths {
  cssPath: string
  designMdPath: string
  dtcgPath: string
  brandCssPath: string
}

/** The shadcn semantic set the spec names, in the order it names them, plus the surfaces the storefront uses. */
const COLOR_TOKENS = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'warning',
  'warning-tint',
  'border',
  'input',
  'ring',
  // ADR 0040: the publisher-colour pair, published so a page built elsewhere can paint a tint the same way.
  'tint',
  'tint-foreground'
]

/**
 * Tailwind 4's default spacing unit. `globals.css` only multiplies it by the root's scale, so the 4-based scale is the
 * framework's. The measured gutters of the design pass are milestone 4's and are deliberately absent.
 */
const DEFAULT_SPACING_REM = 0.25
const SPACING_STEPS = [1, 2, 3, 4, 6, 8]
const ROOT_FONT_PX = 16

/** Reads the declarations of one CSS block — `:root`, `.dark`, or `@theme inline`. */
function block(css: string, selector: string): Map<string, string> {
  const start = css.indexOf(selector)
  if (start === -1) {
    return new Map()
  }
  const open = css.indexOf('{', start)
  const close = css.indexOf('\n}', open)
  const body = css.slice(open + 1, close)
  const found = new Map<string, string>()
  for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    if (name !== undefined && value !== undefined) {
      found.set(name, value.trim())
    }
  }
  return found
}

function toPx(value: string): string | undefined {
  const rem = value.match(/^([\d.]+)rem$/)
  if (rem) {
    return `${Number(rem[1]) * ROOT_FONT_PX}px`
  }
  const px = value.match(/^([\d.]+)px$/)
  return px ? `${Number(px[1])}px` : undefined
}

/**
 * Resolves a radius to px.
 *
 * shadcn derives its scale with `calc(var(--radius) * 1.4)`, and §8.3 replaced that with five declared values —
 * the measured gaps of 4, 3, 5 and 7 come from no `calc()` chain. Both shapes are read, because the derived form
 * comes back the moment a component is installed from the registry with its own radius.
 *
 * `--radius` is a px literal here, not the rem shadcn ships. That is what silently emptied this whole section:
 * `Number('17px')` is NaN, and every radius resolved to undefined.
 */
function resolveRadius(value: string, base: string | undefined): string | undefined {
  const scaled = value.match(/calc\(var\(--radius\)\s*\*\s*([\d.]+)\)/)
  if (scaled) {
    const basePx = base === undefined ? undefined : toPx(base)
    if (basePx === undefined) {
      return undefined
    }
    return `${Math.round(Number(basePx.replace('px', '')) * Number(scaled[1]) * 100) / 100}px`
  }
  return value.includes('var(--radius)') ? (base === undefined ? undefined : toPx(base)) : toPx(value)
}

export interface DesignTokens {
  version: string
  name: string
  description: string
  omitted: { section: string; reason: string }[]
  colors: Record<string, string>
  typography: Record<string, { fontFamily: string }>
  spacing: Record<string, string>
  rounded: Record<string, string>
}

export interface SyncResult {
  /** Repository-relative paths whose content changed. Empty when everything was already in sync. */
  changed: string[]
}

export function tokensFrom(css: string): DesignTokens {
  const light = block(css, ':root {')
  const theme = block(css, '@theme inline {')
  const themeLiteral = block(css, '@theme {')

  const colors: Record<string, string> = {}
  for (const token of COLOR_TOKENS) {
    const value = light.get(`--${token}`)
    if (value !== undefined) {
      colors[token] = value
    }
  }

  // Fonts are declared in `@theme`, not `@theme inline`: they are literal stacks with no runtime variable to
  // bridge. Reading only the inline block published an empty typography section for a milestone.
  const typography: Record<string, { fontFamily: string }> = {}
  for (const [name, value] of [...themeLiteral, ...theme]) {
    const font = name.match(/^--font-([\w-]+)$/)
    if (font?.[1] !== undefined) {
      typography[font[1]] = { fontFamily: value }
    }
  }

  // Radii are literals in `@theme` since ADR 0042 — the App Store's six corners — and were derived in `@theme
  // inline` before it; both blocks are read so a move between them cannot empty the section again.
  const rounded: Record<string, string> = {}
  const base = light.get('--radius')
  for (const [name, value] of [...themeLiteral, ...theme]) {
    const radius = name.match(/^--radius-([\w-]+)$/)
    if (radius?.[1] === undefined) {
      continue
    }
    const resolved = resolveRadius(value, base)
    if (resolved !== undefined) {
      rounded[radius[1]] = resolved
    }
  }

  const unitRem = Number((light.get('--spacing') ?? `${DEFAULT_SPACING_REM}rem`).replace('rem', ''))
  const spacing: Record<string, string> = {}
  for (const step of SPACING_STEPS) {
    spacing[String(step)] = `${step * unitRem * ROOT_FONT_PX}px`
  }

  return {
    version: 'alpha',
    name: 'AltShelf',
    description: 'An App Store-style hub over every public AltStore source. Generated from packages/ui globals.css.',
    omitted: [
      {
        section: 'components',
        reason: 'Component anatomy and its token references land with the storefront in milestone 4.'
      }
    ],
    colors,
    typography,
    spacing,
    rounded
  }
}

/** Splits a DESIGN.md into its frontmatter block and the hand-written body that must survive regeneration. */
function bodyOf(existing: string): string {
  if (!existing.startsWith('---\n')) {
    return existing
  }
  const end = existing.indexOf('\n---', 4)
  return end === -1 ? existing : existing.slice(end + 5).replace(/^\n+/, '')
}

function brandCssFrom(css: string): string {
  const render = (selector: string, declarations: Map<string, string>) =>
    `${selector} {\n${[...declarations].map(([name, value]) => `  ${name}: ${value};`).join('\n')}\n}`

  return [
    '/* Generated by packages/ui/scripts/design-md.ts from packages/ui/src/styles/globals.css. Do not edit.',
    ' *',
    ' * The colours of the design system as plain custom properties, in both schemes, as a desktop has them. A phone and',
    ' * an iPad have a darker page in dark, which design.md gives. Published beside it so that anyone',
    ' * building something on-brand — a single-source deployment, or an agent with no access to the repository —',
    ' * can load two URLs instead of reading the code. */',
    '',
    render(':root', block(css, ':root {')),
    '',
    render('.dark', block(css, '.dark {')),
    ''
  ].join('\n')
}

/** Writes `contents` only when it differs, and reports the repository-relative path when it did. */
function writeIfChanged(path: string, contents: string, changed: string[], root: string): void {
  let current: string | undefined
  try {
    current = readFileSync(path, 'utf8')
  } catch {
    current = undefined
  }
  if (current === contents) {
    return
  }
  writeFileSync(path, contents)
  changed.push(relative(root, path))
}

export async function syncDesignMd(paths: SyncPaths): Promise<SyncResult> {
  const root = paths.designMdPath.replace(/DESIGN\.md$/, '')
  const css = readFileSync(paths.cssPath, 'utf8')
  const changed: string[] = []

  let existing: string
  try {
    existing = readFileSync(paths.designMdPath, 'utf8')
  } catch {
    throw new Error(
      `${paths.designMdPath} does not exist. This script regenerates the frontmatter of a hand-written document; write the body first.`
    )
  }

  // singleQuote matches .oxfmtrc.jsonc, so the formatter and this generator never rewrite each other.
  const frontmatter = stringify(tokensFrom(css), { lineWidth: 0, singleQuote: true })
  writeIfChanged(paths.designMdPath, `---\n${frontmatter}---\n\n${bodyOf(existing)}`, changed, root)
  writeIfChanged(paths.brandCssPath, brandCssFrom(css), changed, root)

  // design.md owns the DTCG format, so the tool produces it rather than this script reimplementing the conversion.
  const exported = await run('pnpm', ['exec', 'design.md', 'export', '--format', 'dtcg', paths.designMdPath], {
    cwd: root
  })
  writeIfChanged(paths.dtcgPath, `${exported.stdout.trim()}\n`, changed, root)

  return { changed }
}

if (process.argv[1]?.endsWith('design-md.ts')) {
  const root = new URL('../../../', import.meta.url).pathname
  const result = await syncDesignMd({
    cssPath: `${root}packages/ui/src/styles/globals.css`,
    designMdPath: `${root}DESIGN.md`,
    dtcgPath: `${root}packages/ui/tokens.dtcg.json`,
    brandCssPath: `${root}apps/web/public/brand.css`
  })
  console.log(
    result.changed.length === 0 ? 'design system already in sync' : `regenerated: ${result.changed.join(', ')}`
  )
}
