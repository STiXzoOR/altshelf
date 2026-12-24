import { converter, parse } from 'culori'

/**
 * Reads design tokens out of `packages/ui/src/styles/globals.css`, which spec §8.3 makes the only place a token is
 * defined.
 *
 * Parsing the stylesheet rather than rendering it is deliberate: a jsdom render resolves nothing useful about custom
 * properties, and a browser render would make the token tests depend on a browser. The trade is that this parser has
 * to understand just enough CSS to find the two blocks that matter, and no more.
 */

const toRgb = converter('rgb')

/**
 * Comments, removed before anything else. `globals.css` records the sRGB colour each token was measured as in a
 * trailing comment, and a declaration splitter that does not strip them silently drops the *next* token in the
 * block rather than failing.
 */
export function stripComments(css: string): string {
  return css.replaceAll(/\/\*[\s\S]*?\*\//g, '')
}

/**
 * What sits between the braces of the first block that opens with `opener`, nested blocks included: a utility, a
 * custom variant, or one state inside a utility. Takes CSS whose comments are already stripped.
 */
export function blockIn(css: string, opener: string): string {
  const at = css.indexOf(`${opener} {`)
  if (at === -1) {
    throw new Error(`${opener} is missing`)
  }

  const open = at + opener.length + 1
  let depth = 1
  let cursor = open + 1
  while (cursor < css.length && depth > 0) {
    if (css[cursor] === '{') {
      depth += 1
    }
    if (css[cursor] === '}') {
      depth -= 1
    }
    cursor += 1
  }
  return css.slice(open + 1, cursor - 1)
}

/** Everything inside `@media`, `@supports` and `@layer` — stripped so the base `:root` is unambiguous. */
function stripAtBlocks(css: string): string {
  let out = ''
  let index = 0

  while (index < css.length) {
    const at = css.indexOf('@', index)
    if (at === -1) {
      out += css.slice(index)
      break
    }

    const isNested = /^@(media|supports|layer)\b/.test(css.slice(at))
    if (!isNested) {
      out += css.slice(index, at + 1)
      index = at + 1
      continue
    }

    out += css.slice(index, at)
    const open = css.indexOf('{', at)
    if (open === -1) {
      break
    }

    let depth = 1
    let cursor = open + 1
    while (cursor < css.length && depth > 0) {
      if (css[cursor] === '{') {
        depth += 1
      }
      if (css[cursor] === '}') {
        depth -= 1
      }
      cursor += 1
    }
    index = cursor
  }

  return out
}

function blockOf(css: string, selector: string): string {
  const name = selector.replace('.', String.raw`\.`)
  const pattern = new RegExp(`(^|[}\\s])${name}\\s*\\{`, 'm')
  const match = pattern.exec(css)
  if (!match) {
    return ''
  }

  const open = css.indexOf('{', match.index)
  let depth = 1
  let cursor = open + 1
  while (cursor < css.length && depth > 0) {
    if (css[cursor] === '{') {
      depth += 1
    }
    if (css[cursor] === '}') {
      depth -= 1
    }
    cursor += 1
  }
  return css.slice(open + 1, cursor - 1)
}

function declarationsOf(block: string): Record<string, string> {
  const tokens: Record<string, string> = {}
  for (const declaration of block.split(';')) {
    const colon = declaration.indexOf(':')
    if (colon === -1) {
      continue
    }
    const name = declaration.slice(0, colon).trim()
    if (!name.startsWith('--')) {
      continue
    }
    tokens[name] = declaration.slice(colon + 1).trim()
  }
  return tokens
}

/**
 * The tokens in force for one scheme. Dark is `:root` overridden by `.dark`, because §8.3 declares them as a pair and
 * the dark block carries only what changes.
 */
export function tokensOf(css: string, scheme: 'light' | 'dark'): Record<string, string> {
  const flat = stripAtBlocks(stripComments(css))
  const light = declarationsOf(blockOf(flat, ':root'))
  if (scheme === 'light') {
    return light
  }
  return { ...light, ...declarationsOf(blockOf(flat, '.dark')) }
}

/**
 * The tokens declared for one scheme inside one `@media` query — the only way to reach the `prefers-contrast: more`
 * overrides, which `tokensOf` strips along with every other at-block.
 */
export function tokensInMedia(css: string, query: string, scheme: 'light' | 'dark'): Record<string, string> {
  const clean = stripComments(css)
  const selector = scheme === 'light' ? ':root' : '.dark'
  const literal = query.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
  const opener = new RegExp(`@media\\s*\\(\\s*${literal}\\s*\\)\\s*\\{`)
  const match = opener.exec(clean)
  if (!match) {
    return {}
  }

  const open = clean.indexOf('{', match.index)
  let depth = 1
  let cursor = open + 1
  while (cursor < clean.length && depth > 0) {
    if (clean[cursor] === '{') {
      depth += 1
    }
    if (clean[cursor] === '}') {
      depth -= 1
    }
    cursor += 1
  }

  const body = clean.slice(open + 1, cursor - 1)
  return declarationsOf(blockOf(body, selector))
}

/** Every `--foo: <colour>` token, skipping the ones that hold a shadow, an easing, a length or a font stack. */
export function colourTokensOf(css: string, scheme: 'light' | 'dark'): Record<string, string> {
  const tokens = tokensOf(css, scheme)
  const colours: Record<string, string> = {}
  for (const [name, value] of Object.entries(tokens)) {
    if (/^--(radius|shadow|ease|font|breakpoint|fs|lh|fw|u|sheet|app-icon)/.test(name)) {
      continue
    }
    if (parse(value) === undefined) {
      continue
    }
    colours[name] = value
  }
  return colours
}

function luminance(colour: string, over: string): number {
  const top = toRgb(parse(colour))
  const ground = toRgb(parse(over))
  if (top === undefined || ground === undefined) {
    throw new Error(`unparseable colour: ${colour} over ${over}`)
  }

  // Composite first: most measured labels carry alpha, and scoring them opaque overstates their contrast.
  const alpha = top.alpha ?? 1
  const channel = (t: number, g: number) => t * alpha + g * (1 - alpha)
  const linear = (value: number) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)

  const r = linear(channel(top.r, ground.r))
  const g = linear(channel(top.g, ground.g))
  const b = linear(channel(top.b, ground.b))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * WCAG contrast ratio of `foreground` over `background`, with the foreground's alpha composited over the ground and
 * the ground assumed opaque. A translucent ground is composited over `page` first by the caller.
 */
export function contrast(foreground: string, background: string, page = '#ffffff'): number {
  const groundLuminance = luminance(background, page)
  const textLuminance = luminance(foreground, flatten(background, page))
  const lighter = Math.max(groundLuminance, textLuminance)
  const darker = Math.min(groundLuminance, textLuminance)
  return (lighter + 0.05) / (darker + 0.05)
}

/**
 * A translucent ground resolved against the page, so text can be scored over what is actually painted. A ground of
 * several layers is flattened from the bottom up, one call for each.
 */
export function flatten(colour: string, page: string): string {
  const top = toRgb(parse(colour))
  const ground = toRgb(parse(page))
  if (top === undefined || ground === undefined) {
    throw new Error(`unparseable colour: ${colour}`)
  }
  const alpha = top.alpha ?? 1
  const mix = (t: number, g: number) => Math.round(Math.min(1, Math.max(0, t * alpha + g * (1 - alpha))) * 255)
  return `rgb(${mix(top.r, ground.r)}, ${mix(top.g, ground.g)}, ${mix(top.b, ground.b)})`
}

/** The 8-bit sRGB triple a colour paints as, which is what a parity screenshot compares. */
export function srgb(colour: string): [number, number, number] {
  const rgb = toRgb(parse(colour))
  if (rgb === undefined) {
    throw new Error(`unparseable colour: ${colour}`)
  }
  const quantise = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 255)
  return [quantise(rgb.r), quantise(rgb.g), quantise(rgb.b)]
}

/**
 * One token by name, or a thrown error naming it. `noUncheckedIndexedAccess` makes every lookup `string | undefined`,
 * and a test that reads a token which does not exist should say which one rather than assert on `undefined`.
 */
export function tokenOf(tokens: Record<string, string>, name: string): string {
  const value = tokens[name]
  if (value === undefined) {
    throw new Error(`${name} is not declared`)
  }
  return value
}

/** A colour's alpha, defaulting to opaque. */
export function alphaOf(colour: string): number {
  return toRgb(parse(colour))?.alpha ?? 1
}
