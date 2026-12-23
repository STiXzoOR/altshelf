/**
 * The cabinet: AltStore's four-lobed mark drawn as an outline, with two shelves inside and app tiles on them.
 *
 * Every number here is spec §8's (`docs/specs/2026-10-19-redesign-design.md`), chosen by the user on 2026-10-17 on a
 * grid of 100 units. The small variant is heavier, not simpler: it keeps both shelves and all five tiles, because a
 * one-shelf simplification was drawn and rejected.
 *
 * The mark is computed rather than traced, so the component, the favicon and a 1024 px raster are one shape at
 * different sampling.
 */

export interface Point {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  width: number
  height: number
  radius: number
}

export type MarkVariant = 'full' | 'small'

export interface MarkPaths {
  viewBox: '0 0 100 100'
  /** The outline with both shelves across it. Drawn with `fill-rule="evenodd"`, or the cabinet fills in. */
  frame: string
  tiles: string
}

interface Shelf {
  y: number
  thickness: number
}

interface TileRow {
  count: number
  size: number
}

interface VariantGeometry {
  stroke: number
  shelves: readonly Shelf[]
  /** One row of tiles for each shelf, in the same order. */
  rows: readonly TileRow[]
  /** Between two tiles of a row. */
  gap: number
  /** Between a tile and the shelf under it. */
  lift: number
}

interface MarkOptions {
  samples?: number
}

export const MARK_GEOMETRY: Readonly<Record<MarkVariant, VariantGeometry>> = {
  full: {
    stroke: 7,
    shelves: [
      { y: 53, thickness: 4.4 },
      { y: 71, thickness: 4.4 }
    ],
    rows: [
      { count: 3, size: 10.8 },
      { count: 2, size: 9.8 }
    ],
    gap: 2.4,
    lift: 1.5
  },
  small: {
    stroke: 8.4,
    shelves: [
      { y: 52.5, thickness: 5.6 },
      { y: 70.5, thickness: 5.6 }
    ],
    rows: [
      { count: 3, size: 12.6 },
      { count: 2, size: 11.4 }
    ],
    gap: 3,
    lift: 1.6
  }
}

const CENTRE = 50

/** From the centre to the tip of a lobe. */
const TIP = 45

const MEAN_RADIUS = 0.8677

/** The Fourier fit to AltStore's traced outline: `[harmonic, amplitude]`, as shares of the tip. */
const HARMONICS = [
  [4, 0.1291],
  [8, 0.0105],
  [12, -0.0047],
  [16, -0.0025],
  [20, -0.0002]
] as const

/** The corner of an iOS icon, as a share of its side. */
const TILE_CORNER = 0.2237

const DEFAULT_SAMPLES = 64

/** Halvings of a segment when looking for where it meets a shelf: far finer than two decimals. */
const BISECTIONS = 20

/** The outline's distance from the centre, `theta` measured from the +x axis. */
export function profileRadius(theta: number): number {
  return (
    TIP * HARMONICS.reduce<number>((sum, [harmonic, share]) => sum + share * Math.cos(harmonic * theta), MEAN_RADIUS)
  )
}

function profileSlope(theta: number): number {
  return (
    -TIP * HARMONICS.reduce<number>((sum, [harmonic, share]) => sum + share * harmonic * Math.sin(harmonic * theta), 0)
  )
}

/** The outline moved towards the centre, along its own normal rather than its radius, so the stroke stays even. */
function contour(samples: number, inset: number): Point[] {
  return Array.from({ length: samples }, (_, index) => {
    const theta = (index / samples) * 2 * Math.PI
    const radius = profileRadius(theta)
    const slope = profileSlope(theta)
    const tangent = {
      x: slope * Math.cos(theta) - radius * Math.sin(theta),
      y: slope * Math.sin(theta) + radius * Math.cos(theta)
    }
    const length = Math.hypot(tangent.x, tangent.y)
    return {
      x: CENTRE + radius * Math.cos(theta) - (inset * tangent.y) / length,
      y: CENTRE + radius * Math.sin(theta) + (inset * tangent.x) / length
    }
  })
}

export function outerContour(samples: number): Point[] {
  return contour(samples, 0)
}

export function innerContour(variant: MarkVariant, samples: number): Point[] {
  return contour(samples, MARK_GEOMETRY[variant].stroke)
}

export function tileRects(variant: MarkVariant): Rect[] {
  const geometry = MARK_GEOMETRY[variant]
  return geometry.rows.flatMap((row, index) => {
    const shelf = geometry.shelves[index]
    if (shelf === undefined) {
      throw new Error(`the ${variant} mark has a row of tiles and no shelf under it`)
    }
    const step = row.size + geometry.gap
    const left = CENTRE - (row.count * step - geometry.gap) / 2
    return Array.from({ length: row.count }, (_, tile) => ({
      x: left + tile * step,
      y: shelf.y - geometry.lift - row.size,
      width: row.size,
      height: row.size,
      radius: row.size * TILE_CORNER
    }))
  })
}

/** A sample of a closed contour, counting on past either end. */
function sampleAt(points: readonly Point[], index: number): Point {
  const point = points[(index + points.length) % points.length]
  if (point === undefined) {
    throw new Error('a contour needs samples')
  }
  return point
}

/** Where the drawn curve is, `t` of the way from sample `index` to the next. */
export function curvePoint(points: readonly Point[], index: number, t: number): Point {
  const before = sampleAt(points, index - 1)
  const from = sampleAt(points, index)
  const to = sampleAt(points, index + 1)
  const after = sampleAt(points, index + 2)
  const along = (a: number, b: number, c: number, d: number): number =>
    b + (t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) / 2

  return {
    x: along(before.x, from.x, to.x, after.x),
    y: along(before.y, from.y, to.y, after.y)
  }
}

/** Two decimals: a hundredth of a unit is a tenth of a pixel at 1024. */
const coordinate = (value: number): string => String(Number(value.toFixed(2)))

const pair = (point: Point): string => `${coordinate(point.x)} ${coordinate(point.y)}`

/** A place on a drawn curve, as a sample's index plus the share of the way to the next: 3.5 is halfway from 3 to 4. */
type Position = number

const pointAt = (points: readonly Point[], position: Position): Point =>
  curvePoint(points, Math.floor(position), position % 1)

/** How the curve is moving there, per sample. */
function velocityAt(points: readonly Point[], position: Position): Point {
  const index = Math.floor(position)
  const t = position % 1
  const before = sampleAt(points, index - 1)
  const from = sampleAt(points, index)
  const to = sampleAt(points, index + 1)
  const after = sampleAt(points, index + 2)
  const along = (a: number, b: number, c: number, d: number): number =>
    (c - a + t * (2 * (2 * a - 5 * b + 4 * c - d) + 3 * t * (3 * (b - c) + d - a))) / 2

  return {
    x: along(before.x, from.x, to.x, after.x),
    y: along(before.y, from.y, to.y, after.y)
  }
}

/**
 * The drawn curve between two places on it, as cubic Béziers, without the `M` that gets the pen there.
 *
 * Between two whole segments the command is `S`: a spline's handles at a sample mirror each other, which is exactly the
 * handle `S` leaves out, and a third of the characters with it.
 */
function arc(points: readonly Point[], from: Position, to: Position): string {
  const samples = Array.from(
    { length: Math.ceil(to) - Math.floor(from) - 1 },
    (_, index) => Math.floor(from) + 1 + index
  )
  const stops = [from, ...samples, to]
  let previous = Number.NaN

  return samples
    .concat(to)
    .map((stop, index) => {
      const start = stops[index] ?? from
      const span = stop - start
      const handle = (position: Position, direction: 1 | -1): Point => {
        const point = pointAt(points, position)
        const velocity = velocityAt(points, position)
        const reach = (direction * span) / 3
        return { x: point.x + velocity.x * reach, y: point.y + velocity.y * reach }
      }
      const end = `${pair(handle(stop, -1))} ${pair(pointAt(points, stop))}`
      const segment = span === previous ? `S${end}` : `C${pair(handle(start, 1))} ${end}`
      previous = span
      return segment
    })
    .join('')
}

interface Stretch {
  from: Position
  to: Position
}

/** Stretches of a curve, joined and closed by straight lines. */
function outline(points: readonly Point[], stretches: readonly Stretch[]): string {
  const drawn = stretches.map(
    (stretch, index) =>
      `${index === 0 ? 'M' : 'L'}${pair(pointAt(points, stretch.from))}${arc(points, stretch.from, stretch.to)}`
  )
  return `${drawn.join('')}Z`
}

interface Crossing {
  right: Position
  left: Position
}

/** Where a level line below the middle meets the wall. Samples run from the right-hand tip, down and round. */
function crossingAt(wall: readonly Point[], y: number): Crossing {
  const positions = wall.flatMap((from, index) => {
    const isBelow = from.y > y
    if (isBelow === sampleAt(wall, index + 1).y > y) {
      return []
    }
    let low = 0
    let high = 1
    for (let step = 0; step < BISECTIONS; step += 1) {
      const middle = (low + high) / 2
      if (curvePoint(wall, index, middle).y > y === isBelow) {
        low = middle
      } else {
        high = middle
      }
    }
    return [index + low]
  })
  const [right, left] = positions
  if (right === undefined || left === undefined) {
    throw new Error(`no wall at ${y}`)
  }
  return { right, left }
}

/**
 * What the shelves leave open of the cabinet: above them, between them and below them.
 *
 * The openings are drawn rather than the shelves. A shelf drawn on its own would share its ends with the wall, and
 * where two edges meet a rasteriser leaves a hairline; this way outline and shelves are one piece.
 */
function openings(wall: readonly Point[], shelves: readonly Shelf[]): string[] {
  const edges = shelves.map((shelf) => ({
    top: crossingAt(wall, shelf.y),
    bottom: crossingAt(wall, shelf.y + shelf.thickness)
  }))

  const first = edges[0]
  const last = edges.at(-1)
  if (first === undefined || last === undefined) {
    throw new Error('a cabinet has shelves')
  }

  return [
    outline(wall, [{ from: first.top.left, to: first.top.right + wall.length }]),
    ...edges.slice(1).map((below, index) => {
      const above = edges[index] ?? first
      return outline(wall, [
        { from: above.bottom.right, to: below.top.right },
        { from: below.top.left, to: above.bottom.left }
      ])
    }),
    outline(wall, [{ from: last.bottom.right, to: last.bottom.left }])
  ]
}

function tileOutline(tile: Rect): string {
  const radius = coordinate(tile.radius)
  const side = coordinate(tile.width - 2 * tile.radius)
  const corner = (x: string, y: string): string => `a${radius} ${radius} 0 0 1 ${x} ${y}`
  return [
    `M${pair({ x: tile.x + tile.radius, y: tile.y })}`,
    `h${side}${corner(radius, radius)}`,
    `v${side}${corner(`-${radius}`, radius)}`,
    `h-${side}${corner(`-${radius}`, `-${radius}`)}`,
    `v-${side}${corner(radius, `-${radius}`)}z`
  ].join('')
}

export function markPaths(variant: MarkVariant, options: MarkOptions = {}): MarkPaths {
  const samples = options.samples ?? DEFAULT_SAMPLES

  return {
    viewBox: '0 0 100 100',
    frame: [
      outline(outerContour(samples), [{ from: 0, to: samples }]),
      ...openings(innerContour(variant, samples), MARK_GEOMETRY[variant].shelves)
    ].join(''),
    tiles: tileRects(variant)
      .map((tile) => tileOutline(tile))
      .join('')
  }
}
