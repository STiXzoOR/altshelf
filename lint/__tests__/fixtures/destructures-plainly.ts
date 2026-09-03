declare const read: (bytes: Uint8Array) => { width: number; height: number }
export function measure(bytes: Uint8Array): number {
  const { width, height } = read(bytes)
  return width * height
}
