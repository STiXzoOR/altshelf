import { describe, expect, it } from 'vitest'
import { FeedError } from '../src/feed-error.ts'
import { sourceKind } from '../src/kinds.ts'
import { parseFeed } from '../src/parse.ts'
import { expectations, loadCorpus } from '../src/test-support/corpus.ts'

const corpus = loadCorpus()
const expected = expectations()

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

  it.each(corpus.map((entry) => [entry.id, entry] as const))('parses %s', (id, entry) => {
    const wanted = expected[id]!

    if (wanted.throws !== undefined) {
      try {
        parseFeed(entry.body, { url: entry.url })
        throw new Error(`${id} was expected to throw ${wanted.throws} and did not`)
      } catch (error) {
        expect(error, id).toBeInstanceOf(FeedError)
        expect((error as FeedError).reason, id).toBe(wanted.throws)
      }
      return
    }

    const result = parseFeed(entry.body, { url: entry.url })
    expect(result.apps.length, `${id} app count`).toBe(wanted.apps)
    expect(sourceKind(result.apps), `${id} kind`).toBe(wanted.kind)
    expect([...new Set(result.warnings.map((warning) => warning.code))].sort(), `${id} warnings`).toEqual(
      wanted.warnings
    )
  })
})

describe('what the corpus says about the ecosystem', () => {
  const parsed = corpus.filter((entry) => expected[entry.id]?.throws === undefined)

  // Parsed once, not once per assertion. Re-parsing 180 feeds in each test timed out on CI's runner while passing
  // on a faster laptop - the kind of difference that only shows up once it is someone else's machine.
  const results = parsed.map((entry) => ({ entry, result: parseFeed(entry.body, { url: entry.url }) }))

  // The acceptance criterion. Everything that does not parse is accounted for below as not being a feed.
  it('parses every captured body that is a feed', () => {
    expect(results).toHaveLength(parsed.length)
    expect(parsed.length).toBeGreaterThan(170)
  })

  // Spec section 2 recorded 35 feeds serving HTML with status 200. The parser finding exactly that many is the
  // evidence that body sniffing is right and that these are captures of error pages, not parser gaps.
  it('rejects exactly the bodies that are not feeds, and only those', () => {
    const thrown = corpus.filter((entry) => expected[entry.id]?.throws !== undefined)
    const byReason = new Map<string, number>()
    for (const entry of thrown) {
      const reason = expected[entry.id]!.throws!
      byReason.set(reason, (byReason.get(reason) ?? 0) + 1)
    }
    expect(byReason.get('html')).toBe(35)
    expect(byReason.get('not-a-feed')).toBe(2)
    expect(byReason.get('not-json') ?? 0).toBe(0)
    expect(byReason.get('empty') ?? 0).toBe(0)
  })

  it('finds apps in almost every feed that parses', () => {
    const empty = parsed.filter((entry) => expected[entry.id]?.apps === 0)
    expect(empty.length, empty.map((entry) => entry.id).join(', ')).toBeLessThanOrEqual(2)
  })

  it('never produces an app without a bundle identifier or a name', () => {
    for (const { entry, result } of results) {
      for (const app of result.apps) {
        expect(app.bundleIdentifier, entry.id).not.toBe('')
        expect(app.name, entry.id).not.toBe('')
      }
    }
  })

  // Warnings go into the database and onto pull request comments. A feed producing thousands of near-identical
  // rows would swamp both, which is why the collector counts rather than lists.
  it('keeps the warnings on any one feed reviewable', () => {
    for (const { entry, result } of results) {
      expect(result.warnings.length, entry.id).toBeLessThan(40)
    }
  })
})
