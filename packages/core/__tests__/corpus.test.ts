import { describe, expect, it } from 'vitest'
import { FeedError } from '../src/feed-error.ts'
import { sourceKind } from '../src/kinds.ts'
import { parseFeed, type ParseResult } from '../src/parse.ts'
import { type CorpusEntry, expectations, loadCorpus } from '../src/test-support/corpus.ts'

const corpus = loadCorpus()
const expected = expectations()

interface Outcome {
  entry: CorpusEntry
  result?: ParseResult
  /** The FeedError reason, when parsing refused the body. */
  reason?: string
  /** Anything that is not a FeedError. A crash is a bug, not an ecosystem fact. */
  crash?: unknown
}

/**
 * Parsed once, at module scope, not once per assertion.
 *
 * The corpus holds an 8.7 MB feed with 8,857 entries. Parsing inside each `it` put that work under the 5 second
 * per-test timeout, which passed on a laptop and failed on CI's slower runner - and on a different fixture each
 * time, so it read as flakiness rather than as the timing problem it was. Module scope has no such budget, and
 * every case below is now a comparison against a precomputed result.
 */
const outcomes: Outcome[] = corpus.map((entry) => {
  try {
    return { entry, result: parseFeed(entry.body, { url: entry.url }) }
  } catch (error) {
    return error instanceof FeedError ? { entry, reason: error.reason } : { entry, crash: error }
  }
})

const parsed = outcomes.filter((outcome) => outcome.result !== undefined)

describe('the captured corpus', () => {
  // Guards every assertion below: if the loader ever returns nothing, the per-fixture cases vanish silently and
  // this suite would report a green with no coverage at all.
  it('is not empty', () => {
    expect(corpus.length).toBeGreaterThanOrEqual(200)
  })

  it('has an expectation recorded for every fixture', () => {
    for (const entry of corpus) {
      expect(Object.keys(expected[entry.id] ?? {}), entry.id).not.toHaveLength(0)
    }
  })

  it('never crashes; a body it cannot read is refused with a reason', () => {
    const crashed = outcomes.filter((outcome) => outcome.crash !== undefined)
    expect(crashed.map((outcome) => `${outcome.entry.id}: ${String(outcome.crash)}`)).toEqual([])
  })

  it.each(outcomes.map((outcome) => [outcome.entry.id, outcome] as const))('parses %s', (id, outcome) => {
    const wanted = expected[id]!

    if (wanted.throws !== undefined) {
      expect(outcome.reason, `${id} should be refused`).toBe(wanted.throws)
      return
    }

    expect(outcome.result, `${id} should parse`).toBeDefined()
    const result = outcome.result!
    expect(result.apps.length, `${id} app count`).toBe(wanted.apps)
    expect(sourceKind(result.apps), `${id} kind`).toBe(wanted.kind)
    expect([...new Set(result.warnings.map((warning) => warning.code))].toSorted(), `${id} warnings`).toEqual(
      wanted.warnings
    )
  })
})

describe('what the corpus says about the ecosystem', () => {
  // The acceptance criterion. Everything that does not parse is accounted for below as not being a feed.
  it('parses every captured body that is a feed', () => {
    expect(parsed.length).toBeGreaterThan(170)
  })

  // Spec section 2 recorded 35 feeds serving HTML with status 200. The parser finding exactly that many is the
  // evidence that body sniffing is right and that these are captures of error pages, not parser gaps.
  it('rejects exactly the bodies that are not feeds, and only those', () => {
    const byReason = new Map<string, number>()
    for (const outcome of outcomes) {
      if (outcome.reason === undefined) {
        continue
      }
      byReason.set(outcome.reason, (byReason.get(outcome.reason) ?? 0) + 1)
    }
    expect(byReason.get('html')).toBe(35)
    expect(byReason.get('not-a-feed')).toBe(2)
    expect(byReason.get('not-json') ?? 0).toBe(0)
    expect(byReason.get('empty') ?? 0).toBe(0)
  })

  it('finds apps in almost every feed that parses', () => {
    const empty = parsed.filter((outcome) => outcome.result!.apps.length === 0)
    expect(empty.length, empty.map((outcome) => outcome.entry.id).join(', ')).toBeLessThanOrEqual(2)
  })

  it('never produces an app without a bundle identifier or a name', () => {
    for (const outcome of parsed) {
      for (const app of outcome.result!.apps) {
        expect(app.bundleIdentifier, outcome.entry.id).not.toBe('')
        expect(app.name, outcome.entry.id).not.toBe('')
      }
    }
  })

  // Warnings go into the database and onto pull request comments. A feed producing thousands of near-identical
  // rows would swamp both, which is why the collector counts rather than lists.
  it('keeps the warnings on any one feed reviewable', () => {
    for (const outcome of parsed) {
      expect(outcome.result!.warnings.length, outcome.entry.id).toBeLessThan(40)
    }
  })
})
