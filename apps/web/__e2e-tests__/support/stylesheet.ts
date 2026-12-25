import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * `globals.css` as text, for the specs that ask a browser about a rule in it before any page uses it.
 *
 * Reading the source keeps the spec and the stylesheet from drifting apart: a query copied into a spec would go on
 * passing after the one in the stylesheet changed.
 */
const source = readFileSync(join(import.meta.dirname, '../../../../packages/ui/src/styles/globals.css'), 'utf8')

export type DeviceClass = 'phone' | 'tablet' | 'desktop'

/** The media query of each device class, out of its `@custom-variant` block. */
export function deviceQueries(): Record<DeviceClass, string> {
  const found = new Map(
    [...source.matchAll(/@custom-variant (phone|tablet|desktop) \{\s*@media ([^{]+?) \{/g)].map((match) => [
      match[1],
      match[2]
    ])
  )

  const query = (name: DeviceClass): string => {
    const value = found.get(name)
    if (value === undefined) {
      throw new Error(`globals.css declares no @custom-variant ${name}`)
    }
    return value
  }

  return { phone: query('phone'), tablet: query('tablet'), desktop: query('desktop') }
}

/** Everything from the text `opener` to the end of the block it opens. */
function ruleAt(opener: string): string {
  const at = source.indexOf(opener)
  if (at === -1) {
    throw new Error(`globals.css has no ${opener}`)
  }

  let depth = 0
  for (let cursor = source.indexOf('{', at); cursor < source.length; cursor += 1) {
    if (source[cursor] === '{') {
      depth += 1
    }
    if (source[cursor] === '}') {
      depth -= 1
      if (depth === 0) {
        return source.slice(at, cursor + 1)
      }
    }
  }
  throw new Error(`${opener} never closes`)
}

/**
 * The room a page is laid out in, with `bleed` and `flood` as plain classes: Tailwind's two at-rules are written out
 * as what they compile to, and nothing else is changed.
 */
export function roomStyles(): string {
  return [
    ruleAt(':root {\n  --gutter:'),
    ruleAt('@media (width >= 740px) {\n  :root {'),
    ruleAt('@media (width >= 900px) {\n  :root {'),
    ruleAt('@variant desktop {\n  :root {').replace('@variant desktop', `@media ${deviceQueries().desktop}`),
    ruleAt('@utility bleed {').replace('@utility bleed', '.bleed'),
    ruleAt('@utility flood {').replace('@utility flood', '.flood')
  ].join('\n')
}
