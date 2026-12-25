import type { Page } from '@playwright/test'
import sharp from 'sharp'

/**
 * Whether each pane of glass on a page frosts what is really behind it.
 *
 * A pane is emptied, so that only what its `backdrop-filter` makes is left inside it, and pictured twice: with no filter,
 * and with one that inverts. Where the pane reaches the page the second picture is the first one's opposite. Where an
 * element around the pane is drawn on its own the filter has nothing to work on, and the two are the same.
 */
export interface GlassFinding {
  selector: string
  /** How much of the pane, from 0 to 1, shows the page through its filter. */
  agreement: number
  /**
   * Why the number says nothing: the pane has a mask, which fades it at its own edges, or something else lies over it,
   * as the page's own bars and an open sheet do.
   */
  excused?: 'self-masked' | 'covered'
}

/** How far off a channel may be: a filter rounds, and what is behind it has been scaled. */
const TOLERANCE = 28

/** Below this share of pixels that differ from their own opposite, inverting shows too little. */
const TELLING = 0.1

const GRID = 16

const MARK = 'data-glass-audit'
const STYLE = 'glass-audit'

/**
 * `[data-glass-audit=on]` is the pane being measured. Its filter is the variable, so a picture is one change away. What is
 * in it goes by its opacity: hidden, a field would lose the focus, and the suggestions under it would close.
 */
const RULES = `
  *, *::before, *::after { transition: none !important; caret-color: transparent !important; }
  [${MARK}='on'] {
    background: transparent !important;
    border-color: transparent !important;
    box-shadow: none !important;
    outline: none !important;
    color: transparent !important;
    pointer-events: auto !important;
    backdrop-filter: var(--${STYLE}) !important;
  }
  [${MARK}='on'] > *, [${MARK}='on']::before, [${MARK}='on']::after {
    opacity: 0 !important;
  }
`

interface Box {
  x: number
  y: number
  width: number
  height: number
}

interface Pane {
  selector: string
  box: Box
  excused?: 'self-masked' | 'covered'
  /**
   * Something around it has a `clip-path`, which by the specification puts its frost out. Chromium does so in most frames
   * and not in all (measured 2026-12-24), so the pictures would answer by chance.
   */
  isClipped: boolean
}

interface MarkOptions {
  mark: string
  style: string
  rules: string
}

interface Marked {
  count: number
  /** Glass on a pseudo-element. It cannot be emptied or asked what lies over it, so it fails: glass goes on an element. */
  pseudo: string[]
  isHeld: boolean
}

interface SettleOptions {
  /** How long nothing has changed for, and how long to wait for that, in milliseconds. */
  quiet: number
  limit: number
}

interface ReadOptions {
  mark: string
  index: number
  isHeld: boolean
  /** How far apart the points are that are asked what lies there, in pixels: a small menu covers a corner. */
  grid: number
}

/**
 * Marks every pane that is drawn, and stops what moves. Answers how many there are.
 *
 * Under an open sheet or menu only what is on the screen counts: a scroll closes some of them, and the rest of the page
 * is measured on its own.
 */
function markPanes(options: MarkOptions): Marked {
  const sheet = document.createElement('style')
  sheet.id = options.style
  sheet.textContent = options.rules
  document.head.append(sheet)

  // What a scroll drives stands where the page is; what a clock drives is brought to its end.
  for (const animation of document.getAnimations()) {
    if (animation.timeline instanceof DocumentTimeline && animation.effect?.getComputedTiming().endTime !== Infinity) {
      animation.finish()
    }
  }

  const isHeld = [...document.querySelectorAll(':modal, :popover-open')].some((layer) => layer.checkVisibility())
  const isOnScreen = (box: DOMRect) =>
    box.bottom > 0 && box.right > 0 && box.top < window.innerHeight && box.left < window.innerWidth
  const panes = [...document.querySelectorAll<HTMLElement>('body *')].filter((element) => {
    const box = element.getBoundingClientRect()
    return (
      getComputedStyle(element).backdropFilter !== 'none' &&
      element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
      box.width >= 8 &&
      box.height >= 8 &&
      (!isHeld || isOnScreen(box))
    )
  })
  for (const [index, element] of panes.entries()) {
    element.setAttribute(options.mark, String(index))
  }
  const pseudo = [...document.querySelectorAll<HTMLElement>('body, body *')].flatMap((element) =>
    ['::before', '::after']
      .filter((side) => {
        const style = getComputedStyle(element, side)
        return style.content !== 'none' && style.backdropFilter !== 'none' && element.checkVisibility()
      })
      .map((side) => {
        const slot = element.getAttribute('data-slot')
        return `${slot === null ? element.tagName.toLowerCase() : `[data-slot="${slot}"]`}${side}`
      })
  )
  return { count: panes.length, pseudo, isHeld }
}

/**
 * Waits until the page has left itself alone for a while: a page that is still taking its scripts over, or a list that
 * is still answering, would change under the measure.
 */
function settle(options: SettleOptions): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      observer.disconnect()
      clearTimeout(limit)
      resolve()
    }
    let quiet = setTimeout(done, options.quiet)
    const limit = setTimeout(done, options.limit)
    const observer = new MutationObserver(() => {
      clearTimeout(quiet)
      quiet = setTimeout(done, options.quiet)
    })
    observer.observe(document, { subtree: true, childList: true, attributes: true, characterData: true })
  })
}

/** Brings one pane into view, and says where the inside of it is and whether it can be judged at all. */
function readPane(options: ReadOptions): Pane {
  const element = document.querySelector<HTMLElement>(`[${options.mark}='${options.index}']`)
  if (element === null) {
    throw new Error('the page changed while its glass was measured')
  }

  const describe = (node: Element): string => {
    const slot = node.getAttribute('data-slot')
    const own = slot === null ? node.tagName.toLowerCase() : `[data-slot="${slot}"]`
    const label = node.getAttribute('aria-label')
    return label === null ? own : `${own}[aria-label="${label}"]`
  }
  const around = element.parentElement?.closest('[data-slot]')
  const selector = [...(around === null || around === undefined ? [] : [describe(around)]), describe(element)].join(' ')

  const at = element.getBoundingClientRect()
  const isInView = at.top >= 0 && at.left >= 0 && at.bottom <= window.innerHeight && at.right <= window.innerWidth
  if (!isInView && !options.isHeld) {
    element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })
  }

  const outer = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  const radius = Number.parseFloat(style.borderTopLeftRadius) || 0
  const inset = Math.min(0.3 * radius, outer.width / 4, outer.height / 4) + 2
  const left = Math.ceil(Math.max(0, outer.left + inset))
  const top = Math.ceil(Math.max(0, outer.top + inset))
  const right = Math.floor(Math.min(window.innerWidth, outer.right - inset))
  const bottom = Math.floor(Math.min(window.innerHeight, outer.bottom - inset))
  const box = { x: left, y: top, width: right - left, height: bottom - top }

  let isClipped = false
  for (let above = element.parentElement; above !== null; above = above.parentElement) {
    isClipped ||= getComputedStyle(above).clipPath !== 'none'
  }

  if (style.maskImage !== 'none') {
    return { selector, box, isClipped, excused: 'self-masked' }
  }

  element.setAttribute(options.mark, 'on')
  const sharesOf = (length: number) => {
    const last = Math.max(2, Math.ceil(length / options.grid))
    return Array.from({ length: last + 1 }, (_, at) => at / last)
  }
  // Never at half a pixel: at the last one the browser rounds up to a point off the screen, where nothing lies.
  const isOwn = (x: number, y: number) => element.contains(document.elementFromPoint(x, y))
  const across = sharesOf(box.width)
  const down = sharesOf(box.height)
  const isCovered =
    box.width < 1 ||
    box.height < 1 ||
    !across.every((x) => down.every((y) => isOwn(left + x * (box.width - 1), top + y * (box.height - 1))))
  return isCovered ? { selector, box, isClipped, excused: 'covered' } : { selector, box, isClipped }
}

async function pictureOf(page: Page, box: Box, filter: string): Promise<Buffer> {
  await page.evaluate(([name, value]) => document.documentElement.style.setProperty(name, value), [
    `--${STYLE}`,
    filter
  ] as const)
  const png = await page.screenshot({ clip: box, scale: 'css', animations: 'allow' })
  return sharp(png).removeAlpha().raw().toBuffer()
}

/** The share of `plain`'s pixels that `filtered` turned into what was expected, among those where that is a change. */
function compare(plain: Buffer, filtered: Buffer, expected: (channel: number) => number) {
  let telling = 0
  let agreeing = 0
  for (let at = 0; at < plain.length; at += 3) {
    const was = [plain[at] ?? 0, plain[at + 1] ?? 0, plain[at + 2] ?? 0]
    const is = [filtered[at] ?? 0, filtered[at + 1] ?? 0, filtered[at + 2] ?? 0]
    if (was.some((channel) => Math.abs(expected(channel) - channel) > 2 * TOLERANCE)) {
      telling += 1
      agreeing += was.every((channel, index) => Math.abs(expected(channel) - (is[index] ?? 0)) <= TOLERANCE) ? 1 : 0
    }
  }
  return { telling: telling / (plain.length / 3), agreement: telling === 0 ? 0 : agreeing / telling }
}

export async function auditGlass(page: Page): Promise<readonly GlassFinding[]> {
  await page.evaluate(settle, { quiet: 400, limit: 10_000 })
  const marked = await page.evaluate(markPanes, { mark: MARK, style: STYLE, rules: RULES })
  const findings: GlassFinding[] = marked.pseudo.map((selector) => ({ selector, agreement: 0 }))

  for (let index = 0; index < marked.count; index += 1) {
    const pane = await page.evaluate(readPane, { mark: MARK, index, isHeld: marked.isHeld, grid: GRID })
    if (pane.excused !== undefined) {
      findings.push({ selector: pane.selector, agreement: 0, excused: pane.excused })
    } else if (pane.isClipped) {
      findings.push({ selector: pane.selector, agreement: 0 })
    } else {
      const plain = await pictureOf(page, pane.box, 'none')
      const inverted = compare(plain, await pictureOf(page, pane.box, 'invert(1)'), (channel) => 255 - channel)
      // A middle grey is nearly its own opposite, so there the pane is asked for black.
      const result =
        inverted.telling >= TELLING
          ? inverted
          : compare(plain, await pictureOf(page, pane.box, 'brightness(0)'), () => 0)
      findings.push({ selector: pane.selector, agreement: result.agreement })
    }
    await page.evaluate(([mark, last]) => document.querySelector(`[${mark}='on']`)?.setAttribute(mark, last), [
      MARK,
      String(index)
    ] as const)
  }

  await page.evaluate(
    ([mark, style]) => {
      document.getElementById(style)?.remove()
      document.documentElement.style.removeProperty(`--${style}`)
      for (const element of document.querySelectorAll(`[${mark}]`)) {
        element.removeAttribute(mark)
      }
    },
    [MARK, STYLE] as const
  )
  return findings
}
