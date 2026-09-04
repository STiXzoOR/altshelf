import type * as React from 'react'
import { contrast, parseTint, toOklchParts } from '@altshelf/core/colors'

/**
 * The one way a publisher's colour reaches a page (ADR 0040, spec §19.5).
 *
 * A feed's `tintColor` is stored as canonical oklch. A hero, a feature card without artwork or a news card paints it
 * through the `--tint` / `--tint-foreground` pair, and this is what decides the pair: the foreground is white, as
 * the App Store's hero text is, and where white does not reach AA the tint is moved along L alone — hue and chroma
 * untouched — towards black until it does. A darkened orange is still that publisher's orange.
 *
 * Decided once, on the server, per page. ADR 0036's objection to the old `--tint` was a contrast computation per row
 * at runtime, and that objection still holds; this runs once for the one element that paints the colour.
 *
 * Nothing here is new colour maths: `@altshelf/core/colors` owns the conversion and the contrast, so the published
 * package is unchanged.
 */
interface TintPair {
  /** The ground, as canonical oklch. */
  tint: string
  /** The words on it. */
  foreground: string
}

const WHITE = 'oklch(1 0 0)'
const AA_BODY_TEXT = 4.5
const STEPS = 100

const round = (value: number, places: number): number => Number(value.toFixed(places))

/** The same rounding `@altshelf/core/colors` formats with, so a tint that needed no change is returned byte for byte. */
const format = (l: number, c: number, h: number): string => `oklch(${round(l, 4)} ${round(c, 4)} ${round(h, 2)})`

export function tintPair(value: string | undefined): TintPair | undefined {
  const canonical = parseTint(value)
  if (canonical === null) {
    return undefined
  }
  if (contrast(canonical, WHITE) >= AA_BODY_TEXT) {
    return { tint: canonical, foreground: WHITE }
  }

  const parts = toOklchParts(canonical)
  if (parts === null) {
    return undefined
  }

  for (let step = 1; step <= STEPS; step += 1) {
    const candidate = format(parts.l * (1 - step / STEPS), parts.c, parts.h)
    if (contrast(candidate, WHITE) >= AA_BODY_TEXT) {
      return { tint: candidate, foreground: WHITE }
    }
  }

  return { tint: format(0, parts.c, parts.h), foreground: WHITE }
}

/**
 * The pair as the inline style a page sets on the element that paints it, or nothing, so the stylesheet's default
 * — the key colour pair — shows through.
 */
export function tintStyle(value: string | undefined): React.CSSProperties | undefined {
  const pair = tintPair(value)
  if (pair === undefined) {
    return undefined
  }
  // Custom properties are not in React's style type; the cast is here and nowhere else.
  return { '--tint': pair.tint, '--tint-foreground': pair.foreground } as React.CSSProperties
}
