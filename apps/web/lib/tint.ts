import type * as React from 'react'
import { contrast, fitToSrgb, toOklchParts } from '@altshelf/core/colors'

/**
 * The one way a publisher's colour reaches a page (ADR 0040, spec §19.5).
 *
 * A feed's `tintColor` is stored as canonical oklch. A hero, an editorial card or a news card paints it
 * through the `--tint` / `--tint-foreground` pair, and this is what decides the pair: the foreground is white, as
 * the App Store's hero text is, and where white does not reach AA on the transparent pill over the tint the tint is
 * moved along L towards black until it does. Its hue stays, and its chroma comes down to what sRGB holds at that lightness,
 * or a browser would clip it and turn the hue. A darkened orange is still that publisher's orange.
 *
 * Decided once, on the server, per page. ADR 0036's objection to the old `--tint` was a contrast computation per row
 * at runtime, and that objection still holds; this runs once for the one element that paints the colour.
 *
 * Nothing here is new colour maths: `@altshelf/core/colors` owns the conversion, the gamut and the contrast.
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

/** The App Store's transparent pill: white at a quarter over the ground. */
const PILL_WHITE = 0.25

const round = (value: number, places: number): number => Number(value.toFixed(places))

const format = (l: number, c: number, h: number): string => `oklch(${round(l, 4)} ${round(c, 4)} ${round(h, 2)})`

/**
 * The lightest thing white has to read on: not the ground, but the ground under the transparent pill — white at a
 * quarter over it, mixed in oklch as the browser mixes `/25` — because a hero's View and a Today card's chin both
 * carry that pill, and on 2026-09-07 white on it scored 2.98 on a teal that white on the ground passed.
 */
const pillGround = (l: number, c: number, h: number): string =>
  format(l + (1 - l) * PILL_WHITE, c * (1 - PILL_WHITE), h)

const readsOnPill = (tint: string): boolean => {
  const parts = toOklchParts(tint)
  return parts !== null && contrast(pillGround(parts.l, parts.c, parts.h), WHITE) >= AA_BODY_TEXT
}

export function tintPair(value: string | undefined): TintPair | undefined {
  const parts = value === undefined ? null : toOklchParts(value)
  if (parts === null) {
    return undefined
  }

  for (let step = 0; step < STEPS; step += 1) {
    const tint = fitToSrgb(format(parts.l * (1 - step / STEPS), parts.c, parts.h))
    if (tint !== null && readsOnPill(tint)) {
      return { tint, foreground: WHITE }
    }
  }

  return { tint: format(0, 0, parts.h), foreground: WHITE }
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
