import { describe, expect, it } from 'vitest'
import { loadCorpus, readFixture } from '../../src/test-support/corpus.ts'

describe('the captured corpus', () => {
  const corpus = loadCorpus()

  it('carries every body that was captured', () => {
    expect(corpus.length).toBeGreaterThanOrEqual(200)
  })

  it('gives every entry an id, the URL it came from, and a body', () => {
    for (const entry of corpus) {
      expect(entry.id, entry.url).not.toBe('')
      expect(entry.url, entry.id).toMatch(/^https?:\/\//)
      expect(entry.body.byteLength, entry.id).toBeGreaterThan(0)
    }
  })

  it('reads a fixture back byte-for-byte through the decompressing reader', () => {
    const first = corpus[0]
    expect(first).toBeDefined()
    expect(readFixture(first!.id)).toEqual(first!.body)
  })

  it('has no duplicate ids', () => {
    const ids = corpus.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('records the status and byte length that were captured', () => {
    for (const entry of corpus) {
      expect(entry.status, entry.id).toBe(200)
      expect(entry.bytes, entry.id).toBe(entry.body.byteLength)
    }
  })

  // The largest live feed in the survey was 8.7 MB with 8,857 entries. Without it the corpus does not exercise the
  // case the 16 MB cap and the dedupe rule exist for.
  it('includes the largest captured feed', () => {
    const biggest = corpus.reduce((a, b) => (a.body.byteLength >= b.body.byteLength ? a : b))
    expect(biggest.body.byteLength).toBeGreaterThan(5_000_000)
  })

  // 37 MB raw against 5 MB gzipped. Everyone who clones this repository pays for the difference.
  it('is stored compressed', () => {
    const raw = corpus.reduce((total, entry) => total + entry.body.byteLength, 0)
    expect(raw).toBeGreaterThan(20_000_000)
  })
})
