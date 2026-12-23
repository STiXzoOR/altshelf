import { describe, expect, it } from 'vitest'
import { awaitServed, type AwaitServedOptions } from '../src/await-served.ts'

const PUBLISHED = new Date('2026-12-23T14:21:30.000Z')
const OLD = '2026-12-13T22:17:35.018Z'

/** A site that gives these answers in turn and then repeats the last, on a clock that only sleeping moves. */
function site(answers: (string | Error | null)[]): AwaitServedOptions {
  let clock = 0
  let asked = 0
  return {
    published: PUBLISHED,
    timeoutMs: 60_000,
    intervalMs: 15_000,
    now: () => clock,
    sleep: async (ms) => {
      clock += ms
    },
    lastIndexedAt: async () => {
      const answer = answers[Math.min(asked, answers.length - 1)] ?? null
      asked += 1
      if (answer instanceof Error) {
        throw answer
      }
      return answer
    }
  }
}

describe('waiting for the site to serve a published catalogue', () => {
  it('ends when the site reports the catalogue this run published', async () => {
    expect(await awaitServed(site([OLD, OLD, PUBLISHED.toISOString()]))).toEqual({
      served: true,
      last: PUBLISHED.toISOString()
    })
  })

  it('accepts a newer catalogue, because a later run has then overtaken this one', async () => {
    expect((await awaitServed(site(['2026-12-23T15:00:00.000Z']))).served).toBe(true)
  })

  it('gives up when the site keeps serving the old one, and says which', async () => {
    expect(await awaitServed(site([OLD]))).toEqual({ served: false, last: OLD })
  })

  it('keeps asking when the site does not answer, since a deployment can be switching over', async () => {
    expect((await awaitServed(site([new Error('503'), PUBLISHED.toISOString()]))).served).toBe(true)
  })

  it('reports the failure when the site never answers', async () => {
    expect(await awaitServed(site([new Error('answered 503')]))).toEqual({ served: false, last: 'answered 503' })
  })

  it('does not take a site with no catalogue for one that is up to date', async () => {
    expect((await awaitServed(site([null]))).served).toBe(false)
  })
})
