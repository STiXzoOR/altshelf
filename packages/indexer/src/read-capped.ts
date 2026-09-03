/**
 * Reads a response body, stopping the moment it passes the cap.
 *
 * Its own module because it carries the one rule of spec §12 that is easy to implement wrongly and impossible to
 * see afterwards: reading the whole body and then measuring it has already spent the memory the 16 MB cap exists to
 * protect. Against a source that serves an endless stream — and the registry's URLs come from strangers — that is
 * the difference between a refused fetch and an exhausted process.
 *
 * Returns `null` when the cap is passed, so an empty body and an oversize one stay distinguishable.
 */
export async function readCapped(body: ReadableStream<Uint8Array>, maxBytes: number): Promise<Uint8Array | null> {
  const reader = body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  try {
    for (;;) {
      const step = await reader.read()
      if (step.done) {
        break
      }

      total += step.value.length
      if (total > maxBytes) {
        // Not awaited. Cancellation is initiated synchronously and that is all this needs; awaiting it waits on the
        // remote end to finish tearing the connection down, which a source that is still sending never does.
        void reader.cancel().catch(() => {})
        return null
      }

      chunks.push(step.value)
    }
  } finally {
    reader.releaseLock()
  }

  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return bytes
}
