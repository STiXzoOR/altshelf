/**
 * Asks the App Store what it knows about the apps the feeds carry (redesign spec §7.8).
 *
 * Most tweaked apps are App Store apps under the same bundle id, and most feeds never say what category an app is
 * in, so the App Store's genre is the best fact there is about them. Apple's lookup endpoint takes many ids in one
 * request, needs no key and answers with what it found.
 *
 * It goes through the feed fetcher like every other request this project makes, which gives it the timeout, the size
 * cap and the User-Agent.
 */
import { setTimeout as pause } from 'node:timers/promises'
import type { AppStoreFacts } from '@altshelf/db/write/app-store-facts'
import type { FetchErrorReason, FetchOutcome } from './fetcher.ts'

export interface AppStoreLookupOptions {
  fetchFeed: (url: string) => Promise<FetchOutcome>
  /** How long to wait between two requests. */
  pauseMs?: number
}

/**
 * Why a request brought no answers: the fetcher's own reasons, a body that is not an answer, or a mistake in this
 * code, which `indexAll` names so that nobody goes looking for it at Apple.
 */
export interface AppStoreFailure {
  reason: FetchErrorReason | 'unreadable' | 'own-error'
  message: string
}

export interface AppStoreLookup {
  /**
   * The App Store's facts by id, or `null` when it has no such app. An id is missing when its request failed. That is
   * not the same as `null`, because the caller keeps its last answer for the one and forgets it for the other.
   */
  answers: ReadonlyMap<string, AppStoreFacts | null>
  /** One for each request that failed. */
  failures: readonly AppStoreFailure[]
}

/** What a run says about its lookup. */
export interface AppStoreReport {
  asked: number
  answered: number
  /** How many times each failure happened, by its reason and message. */
  failures: Record<string, number>
}

/** The report as a run prints it: the totals, then a line for each reason a request failed. */
export function appStoreSummary(report: AppStoreReport): string {
  return [
    `the App Store answered for ${report.answered} of ${report.asked} apps`,
    ...Object.entries(report.failures).map(([failure, count]) => `  ${count} × ${failure}`)
  ].join('\n')
}

const ENDPOINT = 'https://itunes.apple.com/lookup'

const BATCH = 100

/** Apple allows about twenty calls a minute, so the whole catalogue's forty are spread over two. */
const PAUSE_MS = 3000

/** What a bundle id is made of. Feeds publish ids that are not, and the App Store cannot have those. */
const BUNDLE_ID = /^[a-z0-9._-]+$/

type Raw = Record<string, unknown>

const isObject = (value: unknown): value is Raw => typeof value === 'object' && value !== null

/** The results by lower-cased bundle id, or `null` when the body is not an answer. */
function readResults(bytes: Uint8Array): Map<string, AppStoreFacts> | null {
  let body: unknown
  try {
    body = JSON.parse(new TextDecoder().decode(bytes))
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null
    }
    throw error
  }
  if (!isObject(body) || !Array.isArray(body['results'])) {
    return null
  }

  const facts = new Map<string, AppStoreFacts>()
  for (const result of body['results'] as unknown[]) {
    if (!isObject(result)) {
      continue
    }
    const bundleId = result['bundleId']
    const genre = result['primaryGenreName']
    const artist = result['artistName']
    if (typeof bundleId === 'string' && typeof genre === 'string' && typeof artist === 'string') {
      facts.set(bundleId.toLowerCase(), { genre, artist })
    }
  }
  return facts
}

/** The failure in an outcome that carried no facts. */
function failureOf(outcome: FetchOutcome): AppStoreFailure {
  if (outcome.status === 'error') {
    return { reason: outcome.reason, message: outcome.message }
  }
  return { reason: 'unreadable', message: 'the body is not a lookup answer' }
}

/** Asks about every id. A request that fails is reported and never thrown; an error of our own is thrown. */
export async function lookupAppStore(
  bundleIds: readonly string[],
  options: AppStoreLookupOptions
): Promise<AppStoreLookup> {
  const answers = new Map<string, AppStoreFacts | null>()
  const failures: AppStoreFailure[] = []

  // The App Store ignores case, and a feed may wrap an id in spaces, so several ids can be one question.
  const spellings = new Map<string, string[]>()
  for (const bundleId of bundleIds) {
    const asked = bundleId.trim().toLowerCase()
    if (BUNDLE_ID.test(asked)) {
      spellings.set(asked, [...(spellings.get(asked) ?? []), bundleId])
    } else {
      answers.set(bundleId, null)
    }
  }

  const questions = [...spellings.keys()]
  for (let start = 0; start < questions.length; start += BATCH) {
    if (start > 0) {
      await pause(options.pauseMs ?? PAUSE_MS)
    }

    const batch = questions.slice(start, start + BATCH)
    const query = new URLSearchParams({ bundleId: batch.join(','), entity: 'software', country: 'us' })
    const outcome = await options.fetchFeed(`${ENDPOINT}?${query}`)
    const results = outcome.status === 'ok' ? readResults(outcome.bytes) : null
    if (results === null) {
      failures.push(failureOf(outcome))
      continue
    }

    for (const asked of batch) {
      for (const bundleId of spellings.get(asked) ?? []) {
        answers.set(bundleId, results.get(asked) ?? null)
      }
    }
  }

  return { answers, failures }
}
