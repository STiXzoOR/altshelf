import { describe, expect, it } from 'vitest'
import {
  curvePoint,
  innerContour,
  MARK_GEOMETRY,
  markPaths,
  type MarkVariant,
  outerContour,
  type Point,
  profileRadius,
  tileRects
} from '@altshelf/ui/brand/mark'

const VARIANTS: readonly MarkVariant[] = ['full', 'small']

/** The sampling the spec asks for when a contour is measured rather than drawn. */
const FINE = 2900

const CENTRE = 50

/** The point `offset` steps after `index`, going round. */
function at(points: readonly Point[], index: number): Point {
  const point = points[index % points.length]
  if (point === undefined) {
    throw new Error('an empty contour')
  }
  return point
}

function distanceToSegment(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const along = ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy)
  const t = Math.min(1, Math.max(0, along))
  return Math.hypot(point.x - from.x - t * dx, point.y - from.y - t * dy)
}

function distanceToContour(point: Point, contour: readonly Point[]): number {
  let nearest = Number.POSITIVE_INFINITY
  for (let index = 0; index < contour.length; index += 1) {
    nearest = Math.min(nearest, distanceToSegment(point, at(contour, index), at(contour, index + 1)))
  }
  return nearest
}

/** Which side of the line through `from` and `to` the point falls on. */
function side(from: Point, to: Point, point: Point): number {
  return Math.sign((to.x - from.x) * (point.y - from.y) - (to.y - from.y) * (point.x - from.x))
}

/** How many pairs of segments that share no end cross each other. */
function crossings(contour: readonly Point[]): number {
  let found = 0
  for (let first = 0; first < contour.length; first += 1) {
    const a = at(contour, first)
    const b = at(contour, first + 1)
    for (let second = first + 2; second < contour.length; second += 1) {
      if (first === 0 && second === contour.length - 1) {
        continue
      }
      const c = at(contour, second)
      const d = at(contour, second + 1)
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) {
        found += 1
      }
    }
  }
  return found
}

function isInside(point: Point, contour: readonly Point[]): boolean {
  let inside = false
  for (let index = 0; index < contour.length; index += 1) {
    const a = at(contour, index)
    const b = at(contour, index + 1)
    if (a.y > point.y !== b.y > point.y && point.x < a.x + ((point.y - a.y) / (b.y - a.y)) * (b.x - a.x)) {
      inside = !inside
    }
  }
  return inside
}

/** The closed outlines a path is made of, without their closing letter. */
const subpaths = (path: string): string[] => path.split(/z/i).filter((outline) => outline.length > 0)

/** How finely a test walks each Bézier. */
const STEPS = 24

/** The points along each of a path's outlines, from the four absolute commands the frame is written in. */
function flatten(path: string): Point[][] {
  return subpaths(path).map((outline) => {
    const points: Point[] = []
    let pen: Point = { x: 0, y: 0 }
    let mirrored: Point = pen
    for (const [, command, body] of outline.matchAll(/([MLCS])([^MLCS]*)/g)) {
      const numbers = (body ?? '').trim().split(' ').map(Number)
      const pairs = Array.from({ length: numbers.length / 2 }, (_, index) => ({
        x: numbers[index * 2] ?? Number.NaN,
        y: numbers[index * 2 + 1] ?? Number.NaN
      }))
      const end = at(pairs, pairs.length - 1)
      if (command === 'M' || command === 'L') {
        points.push(end)
      } else {
        const from = pen
        const first = command === 'C' ? at(pairs, 0) : mirrored
        const second = at(pairs, pairs.length - 2)
        for (let step = 1; step <= STEPS; step += 1) {
          const t = step / STEPS
          const along = (a: number, b: number, c: number, d: number): number =>
            (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d
          points.push({ x: along(from.x, first.x, second.x, end.x), y: along(from.y, first.y, second.y, end.y) })
        }
        mirrored = { x: 2 * end.x - second.x, y: 2 * end.y - second.y }
      }
      pen = end
    }
    return points
  })
}

/** Whether `evenodd` paints this point: it is inside an odd number of the outlines. */
const isPainted = (point: Point, outlines: readonly Point[][]): boolean =>
  outlines.filter((outline) => isInside(point, outline)).length % 2 === 1

describe('the outline’s profile', () => {
  it('puts the tip of a lobe at 45 units', () => {
    expect(profileRadius(0)).toBeCloseTo(45, 2)
  })

  it('narrows to three quarters of that between two lobes', () => {
    expect(profileRadius(Math.PI / 4)).toBeCloseTo(33.82, 2)
  })

  it('is the same on all four sides, and in a mirror', () => {
    for (let index = 0; index < 100; index += 1) {
      const theta = (index / 100) * 2 * Math.PI
      expect(profileRadius(theta + Math.PI / 2)).toBeCloseTo(profileRadius(theta), 9)
      expect(profileRadius(-theta)).toBeCloseTo(profileRadius(theta), 9)
    }
  })
})

describe.each(VARIANTS)('the inner edge of the %s mark', (variant) => {
  const outer = outerContour(FINE)
  const inner = innerContour(variant, FINE)

  it('keeps the outline one thickness all the way round', () => {
    const distances = inner.map((point) => distanceToContour(point, outer))

    expect(Math.min(...distances)).toBeGreaterThanOrEqual(MARK_GEOMETRY[variant].stroke - 0.05)
    expect(Math.max(...distances)).toBeLessThanOrEqual(MARK_GEOMETRY[variant].stroke + 0.05)
  })

  it('never crosses itself', () => {
    expect(crossings(inner)).toBe(0)
  })
})

interface ExpectedRow {
  size: number
  bottom: number
  xs: readonly number[]
}

describe('the tiles', () => {
  const expected: Record<MarkVariant, Record<'top' | 'low', ExpectedRow>> = {
    full: {
      top: { size: 10.8, bottom: 51.5, xs: [31.4, 44.6, 57.8] },
      low: { size: 9.8, bottom: 69.5, xs: [39, 51.2] }
    },
    small: {
      top: { size: 12.6, bottom: 50.9, xs: [28.1, 43.7, 59.3] },
      low: { size: 11.4, bottom: 68.9, xs: [37.1, 51.5] }
    }
  }

  it.each(VARIANTS)('stand three over two on the shelves of the %s mark', (variant) => {
    const rows = [expected[variant].top, expected[variant].low]
    const wanted = rows.flatMap((row) => row.xs.map((x) => ({ x, size: row.size, bottom: row.bottom })))
    const tiles = tileRects(variant)

    expect(tiles).toHaveLength(5)
    for (const [index, tile] of tiles.entries()) {
      expect(tile.x).toBeCloseTo(wanted[index]?.x ?? Number.NaN, 6)
      expect(tile.width).toBeCloseTo(wanted[index]?.size ?? Number.NaN, 6)
      expect(tile.height).toBeCloseTo(wanted[index]?.size ?? Number.NaN, 6)
      expect(tile.y + tile.height).toBeCloseTo(wanted[index]?.bottom ?? Number.NaN, 6)
    }
  })

  it.each(VARIANTS)('are cut like an app’s icon in the %s mark', (variant) => {
    for (const tile of tileRects(variant)) {
      expect(tile.radius / tile.width).toBeCloseTo(0.2237, 6)
    }
  })

  it('round a 10.8 tile by 2.416', () => {
    expect(tileRects('full')[0]?.radius).toBeCloseTo(2.416, 3)
  })

  it.each(VARIANTS)('stay inside the cabinet of the %s mark', (variant) => {
    const wall = innerContour(variant, FINE)

    for (const tile of tileRects(variant)) {
      for (const x of [tile.x, tile.x + tile.width]) {
        for (const y of [tile.y, tile.y + tile.height]) {
          expect(isInside({ x, y }, wall), `${x}, ${y}`).toBe(true)
        }
      }
    }
  })
})

describe('the drawn paths', () => {
  it('fit a hundred units and write few enough characters to sit in a page', () => {
    const paths = markPaths('small')

    expect(paths.viewBox).toBe('0 0 100 100')
    expect(paths.frame.length).toBeLessThanOrEqual(4000)
  })

  it('draw with 64 samples unless told otherwise', () => {
    expect(markPaths('full')).toEqual(markPaths('full', { samples: 64 }))
    expect(markPaths('full', { samples: 256 }).frame.length).toBeGreaterThan(markPaths('full').frame.length)
  })

  it('follow the profile to a tenth of a unit from 64 samples', () => {
    const samples = outerContour(64)

    for (let index = 0; index < 1000; index += 1) {
      const position = (index / 1000) * samples.length
      const point = curvePoint(samples, Math.floor(position), position % 1)
      const radius = Math.hypot(point.x - CENTRE, point.y - CENTRE)
      const theta = Math.atan2(point.y - CENTRE, point.x - CENTRE)
      expect(Math.abs(radius - profileRadius(theta))).toBeLessThanOrEqual(0.1)
    }
  })

  it.each(VARIANTS)('paint the outline of the %s mark and leave the cabinet open', (variant) => {
    const outlines = flatten(markPaths(variant).frame)
    const stroke = MARK_GEOMETRY[variant].stroke

    for (const theta of [0, Math.PI / 4, Math.PI, (3 * Math.PI) / 2]) {
      const inOutline = profileRadius(theta) - stroke / 2
      const point = { x: CENTRE + inOutline * Math.cos(theta), y: CENTRE + inOutline * Math.sin(theta) }
      expect(isPainted(point, outlines), `${theta}`).toBe(true)
    }
    expect(isPainted({ x: CENTRE, y: 30 }, outlines), 'above the shelves').toBe(false)
    expect(isPainted({ x: CENTRE, y: 65 }, outlines), 'between them').toBe(false)
    expect(isPainted({ x: CENTRE, y: 79 }, outlines), 'below them').toBe(false)
  })

  it.each(VARIANTS)('put both shelves of the %s mark where the geometry says', (variant) => {
    const outlines = flatten(markPaths(variant).frame)

    for (const shelf of MARK_GEOMETRY[variant].shelves) {
      const bottom = shelf.y + shelf.thickness
      expect(isPainted({ x: CENTRE, y: shelf.y - 0.02 }, outlines)).toBe(false)
      expect(isPainted({ x: CENTRE, y: shelf.y + 0.02 }, outlines)).toBe(true)
      expect(isPainted({ x: CENTRE, y: bottom - 0.02 }, outlines)).toBe(true)
      expect(isPainted({ x: CENTRE, y: bottom + 0.02 }, outlines)).toBe(false)
    }
  })

  // A shelf drawn as an outline of its own shares its ends with the wall, and a rasteriser leaves a hairline there.
  it.each(VARIANTS)('run the shelves of the %s mark into the wall without a seam', (variant) => {
    const outlines = flatten(markPaths(variant).frame)
    const wall = innerContour(variant, FINE)

    for (const shelf of MARK_GEOMETRY[variant].shelves) {
      for (const y of [shelf.y + 0.1, shelf.y + shelf.thickness / 2, shelf.y + shelf.thickness - 0.1]) {
        const xs = wall.filter((point) => Math.abs(point.y - y) < 0.1).map((point) => point.x)
        const left = Math.min(...xs) - 1
        const right = Math.max(...xs) + 1
        for (let index = 0; index <= 1000; index += 1) {
          const x = left + ((right - left) * index) / 1000
          expect(isPainted({ x, y }, outlines), `${x}, ${y}`).toBe(true)
        }
      }
    }
    // One outline and the three openings between the shelves: no edge of a shelf is drawn against the wall.
    expect(outlines).toHaveLength(4)
  })

  it.each(VARIANTS)('draw five tiles in the %s mark', (variant) => {
    expect(subpaths(markPaths(variant).tiles)).toHaveLength(5)
  })
})
