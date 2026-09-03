import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The two type scales, per spec §8.3.
 *
 * iOS Dynamic Type sizes on phones, apps.apple.com sizes from 1000 px, and every size a multiple of `--u` so a
 * reader who raises their text size scales the whole interface rather than none of it. shadcn's `text-sm` /
 * `text-base` scale has no expression for this, which is why the `t-*` utilities exist.
 *
 * Three things here are easy to get wrong and invisible until a parity screenshot fails, so they are asserted
 * directly: that no size is a raw pixel value, that the desktop scale actually overrides at 1000 px, and that the
 * weights which differ between the two scales are properties rather than literals.
 */

const root = join(import.meta.dirname, '../../../..')
const css = readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8')

/** Every utility §8.3 requires, in the order the scale runs. */
const UTILITIES = [
  't-large-title',
  't-large-title-em',
  't-header',
  't-title-1',
  't-title-1-em',
  't-title-2',
  't-title-2-em',
  't-title-3',
  't-title-3-em',
  't-headline',
  't-body',
  't-body-em',
  't-body-tall',
  't-callout',
  't-callout-em',
  't-subhead',
  't-subhead-em',
  't-footnote',
  't-footnote-em',
  't-caption',
  't-caption-em'
] as const

/** The three weights that change between the phone and desktop scales, so they cannot be literals. */
const VARIABLE_WEIGHTS = [
  { utility: 't-headline', property: '--fw-headline', phone: '600', desktop: '700' },
  { utility: 't-footnote-em', property: '--fw-footnote-em', phone: '600', desktop: '700' },
  { utility: 't-caption-em', property: '--fw-caption-em', phone: '600', desktop: '500' }
] as const

describe('the t-* utilities', () => {
  for (const utility of UTILITIES) {
    it(`@utility ${utility} is declared`, () => {
      expect(css).toContain(`@utility ${utility} {`)
    })
  }

  it('declares no utility the scale does not name', () => {
    const declared = [...css.matchAll(/@utility (t-[a-z0-9-]+) \{/g)].map((match) => match[1] ?? '')

    expect(declared.toSorted()).toEqual([...UTILITIES].toSorted())
  })
})

describe('every size is built from --u', () => {
  it('declares --u as 1rem / 16 at the base', () => {
    expect(css).toMatch(/--u:\s*calc\(1rem \/ 16\)/)
  })

  it('declares --u as 1rem / 17 only under the Dynamic Type branch', () => {
    // The iOS body size. Outside the `-apple-system-body` support query this would rescale every size on every
    // browser, which is a whole-site parity failure that looks like a font bug.
    const branch = css.slice(css.indexOf('@supports (font: -apple-system-body)'))
    expect(branch).toMatch(/--u:\s*calc\(1rem \/ 17\)/)
    expect(branch).toContain('font: -apple-system-body')

    const beforeBranch = css.slice(0, css.indexOf('@supports (font: -apple-system-body)'))
    expect(beforeBranch).not.toMatch(/--u:\s*calc\(1rem \/ 17\)/)
  })

  it('sets no font size as a raw pixel value', () => {
    const sizes = [...css.matchAll(/--(?:fs|lh)-[a-z0-9-]+:\s*([^;]+);/g)].map((match) => (match[1] ?? '').trim())

    expect(sizes).not.toHaveLength(0)
    for (const size of sizes) {
      expect(size, `${size} is not a multiple of --u`).toMatch(/^calc\(\d+ \* var\(--u\)\)$/)
    }
  })
})

describe('the desktop scale', () => {
  it('overrides at 1000px, which is where the App Store sizes take over', () => {
    const desktop = css.slice(css.indexOf('The desktop type scale'))
    expect(desktop).toMatch(/@media \(min-width: 1000px\)/)
    expect(desktop).toMatch(/--fs-large-title:\s*calc\(26 \* var\(--u\)\)/)
    expect(desktop).toMatch(/--fs-body:\s*calc\(13 \* var\(--u\)\)/)
  })

  it('changes the three weights that differ between the scales', () => {
    const desktop = css.slice(css.indexOf('The desktop type scale'))
    for (const weight of VARIABLE_WEIGHTS) {
      expect(desktop, `${weight.property} does not change on desktop`).toContain(
        `${weight.property}: ${weight.desktop}`
      )
    }
  })
})

describe('the variable weights are properties, not literals', () => {
  for (const weight of VARIABLE_WEIGHTS) {
    it(`${weight.utility} reads ${weight.property}`, () => {
      // Writing the phone weight as a literal would silently keep it on desktop, where the App Store scale uses a
      // different one — a difference of exactly one font-weight step that no reviewer spots.
      const block = css.slice(css.indexOf(`@utility ${weight.utility} {`))
      const body = block.slice(0, block.indexOf('}'))

      expect(body).toContain(`font-weight: var(${weight.property})`)
      expect(body).not.toContain(`font-weight: ${weight.phone}`)
    })
  }
})
