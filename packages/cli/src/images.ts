/**
 * Image dimensions, read from the header rather than by decoding.
 *
 * `build` fills in a screenshot's width and height when it points at a local file, because the validator requires
 * them on iPad screenshots and asking a maintainer to measure a PNG by hand is how they end up wrong.
 *
 * Only the header is read: a 4 MB screenshot costs the first few dozen bytes, not a decode.
 */

export interface Dimensions {
  width: number
  height: number
}

const readU16 = (bytes: Uint8Array, at: number): number => (bytes[at]! << 8) | bytes[at + 1]!
const readU32 = (bytes: Uint8Array, at: number): number =>
  ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | bytes[at + 3]!) >>> 0

/** JPEG carries its size in a start-of-frame marker, which sits after a variable number of other segments. */
function jpegSize(bytes: Uint8Array): Dimensions | null {
  let at = 2
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) {
      at += 1
      continue
    }
    const marker = bytes[at + 1]!
    if (marker === 0xff) {
      at += 1
      continue
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2
      continue
    }
    const isStartOfFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
    if (isStartOfFrame) {
      return { height: readU16(bytes, at + 5), width: readU16(bytes, at + 7) }
    }
    at += 2 + readU16(bytes, at + 2)
  }
  return null
}

/** `{ width, height }` for a PNG or JPEG, `null` for anything else. Never throws. */
export function imageSize(bytes: Uint8Array): Dimensions | null {
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { width: readU32(bytes, 16), height: readU32(bytes, 20) }
  }
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return jpegSize(bytes)
  }
  return null
}
