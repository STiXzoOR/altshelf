import { describe, expect, it } from 'vitest'
import { awaitServed, type AwaitServedOptions, type Health } from '../src/await-served.ts'

const PUBLISHED = new Date('2026-12-23T14:21:30.000Z')
const OLD = '2026-12-13T22:17:35.018Z'

/** A site that gives these answers in turn and then repeats the last, on a clock that only sleeping moves. */
function site(answers: (string | Health | Error | null)[]): AwaitServedOptions {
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
    health: async () => {
      const answer = answers[Math.min(asked, answers.length - 1)] ?? null
      asked += 1
      if (answer instanceof Error) {
        throw answer
      }
      return typeof answer === 'string' ? { lastIndexedAt: answer } : (answer ?? { lastIndexedAt: null })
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

  describe('and the deployment that carries it', () => {
    const date = PUBLISHED.toISOString()

    it('does not take the deployment before it for the new one, though both carry this catalogue', async () => {
      const old = { lastIndexedAt: date, deployment: '100-1' }
      const options = { ...site([old]), deployment: '101-1' }
      expect(await awaitServed(options)).toEqual({ served: false, last: `${date}, from the deployment 100-1` })
    })

    it('ends when the new one answers', async () => {
      const answers = [date, { lastIndexedAt: date, deployment: '100-1' }, { lastIndexedAt: date, deployment: '101-1' }]
      expect(await awaitServed({ ...site(answers), deployment: '101-1' })).toEqual({
        served: true,
        last: `${date}, from the deployment 101-1`
      })
    })

    it('still wants the catalogue: the right deployment with an old one is not enough', async () => {
      const stale = { lastIndexedAt: OLD, deployment: '101-1' }
      expect((await awaitServed({ ...site([stale]), deployment: '101-1' })).served).toBe(false)
    })
  })
})
