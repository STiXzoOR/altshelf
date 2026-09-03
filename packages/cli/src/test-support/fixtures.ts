/**
 * Structurally valid image bytes, for tests.
 *
 * `image-size` validates chunk structure rather than trusting a magic number, which is the reason to use it - so a
 * test fixture has to be a real header, not four bytes that look like one. These build the smallest headers that
 * are genuinely well formed.
 */

/** A PNG signature followed by a complete IHDR chunk. */
export function pngHeader(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(33)
  const view = new DataView(bytes.buffer)

  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
  view.setUint32(8, 13, false)
  bytes.set([0x49, 0x48, 0x44, 0x52], 12) // "IHDR"
  view.setUint32(16, width, false)
  view.setUint32(20, height, false)
  bytes[24] = 8 // bit depth
  bytes[25] = 2 // colour type: truecolour

  return bytes
}

/** A JFIF start-of-image, an APP0 segment, and a baseline start-of-frame carrying the dimensions. */
export function jpegHeader(width: number, height: number): Uint8Array {
  const app0 = [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0, 1, 0, 1, 0, 0]
  const bytes = new Uint8Array([
    0xff,
    0xd8,
    ...app0,
    0xff,
    0xc0,
    0x00,
    0x11,
    0x08,
    0,
    0,
    0,
    0,
    0x03,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
  ])

  const view = new DataView(bytes.buffer)
  const sof = 2 + app0.length
  view.setUint16(sof + 5, height, false)
  view.setUint16(sof + 7, width, false)

  return bytes
}
