/**
 * Image dimensions, read from the header rather than by decoding.
 *
 * `build` fills in a screenshot's width and height when it points at a local file, because the validator requires
 * them on iPad screenshots and asking a maintainer to measure a PNG by hand is how they end up wrong.
 *
 * `image-size` does the reading. It covers far more formats than the two a hand-written reader would, and it
 * validates the chunk structure rather than trusting a magic number - a truncated file is refused instead of
 * yielding a plausible-looking size.
 */
import { imageSize as read } from 'image-size'

export interface Dimensions {
  width: number
  height: number
}

/** `{ width, height }` for any format `image-size` knows, `null` for anything else. Never throws. */
export function imageSize(bytes: Uint8Array): Dimensions | null {
  try {
    const { width, height } = read(bytes)
    return typeof width === 'number' && typeof height === 'number' ? { width, height } : null
  } catch {
    return null
  }
}
