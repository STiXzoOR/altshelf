import { stubScreen } from '@altshelf/vitest-config/match-media'

/** A screen this wide with a mouse, which is what most tests need. One with a finger asks for `stubScreen` itself. */
export function stubMatchMediaAtWidth(width: number): void {
  stubScreen({ width })
}
