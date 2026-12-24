import { parseTint, toOklchParts } from '@altshelf/core/colors'

/**
 * Recipe D (redesign §4.3): a ground painted from the colours of the apps on it, as the App Store paints a collection.
 *
 * The darkest goes to the bottom left, where the words are, then top right, bottom right and top left. Greys and
 * near-blacks are dropped, because a corner of either reads as a hole. Fewer than four repeat.
 *
 * It promises no contrast: a ground that carries words is given colours white already reads on.
 */
const CORNERS = 4
const GREY = 0.02
const NEAR_BLACK = 0.2

type Corners = readonly [bottomLeft: string, topRight: string, bottomRight: string, topLeft: string]

export function cornerColours(colours: readonly string[]): Corners | undefined {
  const usable = colours
    .flatMap((colour) => {
      const canonical = parseTint(colour)
      const parts = toOklchParts(colour)
      return canonical === null || parts === null || parts.c < GREY || parts.l < NEAR_BLACK
        ? []
        : [{ colour: canonical, l: parts.l }]
    })
    .slice(0, CORNERS)
    .toSorted((a, b) => a.l - b.l)
  const darkest = usable[0]?.colour
  if (darkest === undefined) {
    return undefined
  }

  const cornerAt = (index: number): string => usable[index % usable.length]?.colour ?? darkest
  return [darkest, cornerAt(1), cornerAt(2), cornerAt(3)]
}

export function fourCornerGradient(colours: readonly string[]): string | undefined {
  const corners = cornerColours(colours)
  if (corners === undefined) {
    return undefined
  }

  const [bottomLeft, topRight, bottomRight, topLeft] = corners
  return [
    `radial-gradient(circle at 3% -50%, ${topLeft} 20%, transparent 70%)`,
    `radial-gradient(circle at -50% 120%, ${bottomLeft} 40%, transparent 80%)`,
    `radial-gradient(circle at 140% -50%, ${topRight} 60%, transparent 80%)`,
    `radial-gradient(circle at 62% 100%, ${bottomRight} 50%, transparent 100%)`,
    bottomLeft
  ].join(', ')
}
