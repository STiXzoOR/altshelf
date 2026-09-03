import { describe, expect, it } from 'vitest'
import { readCapped } from '../src/read-capped.ts'

interface CountingStream {
  stream: ReadableStream<Uint8Array>
  pulls: () => number
  cancelled: () => boolean
}

/** A stream of `chunks` chunks of `size` bytes that reports how much of it was actually consumed. */
function countingStream(chunks: number, size: number): CountingStream {
  let pulls = 0
  let cancelled = false
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulls += 1
      controller.enqueue(new Uint8Array(size))
      if (pulls >= chunks) {
        controller.close()
      }
    },
    cancel() {
      cancelled = true
    }
  })
  return { stream, pulls: () => pulls, cancelled: () => cancelled }
}

describe('readCapped', () => {
  it('returns the whole body when it fits', async () => {
    const source = countingStream(4, 1024)
    const bytes = await readCapped(source.stream, 1024 * 1024)
    expect(bytes?.length).toBe(4096)
  })

  // The rule this file exists for. An implementation that buffers the body and then checks its length has already
  // spent the memory the 16 MB cap is there to protect, which against a hostile source is the whole attack.
  it('stops pulling as soon as the cap is passed, rather than reading it all and then measuring', async () => {
    const source = countingStream(1024, 1024)

    const bytes = await readCapped(source.stream, 4096)

    expect(bytes).toBeNull()
    expect(source.pulls(), 'stopped near the cap, not after the whole megabyte').toBeLessThanOrEqual(6)
  })

  it('cancels the source, so the connection is not left draining', async () => {
    const source = countingStream(1024, 1024)
    await readCapped(source.stream, 4096)
    expect(source.cancelled()).toBe(true)
  })

  it('accepts a body of exactly the cap', async () => {
    const source = countingStream(4, 1024)
    expect((await readCapped(source.stream, 4096))?.length).toBe(4096)
  })

  it('returns an empty body rather than null, so empty and oversize stay distinguishable', async () => {
    const empty = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.close()
      }
    })
    expect((await readCapped(empty, 4096))?.length).toBe(0)
  })
})
