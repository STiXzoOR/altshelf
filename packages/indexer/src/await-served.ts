/**
 * Waits for the site to serve the catalogue a run published.
 *
 * Freshness is a deployment (ADR 0044), and a deploy hook answers when the build is queued rather than when it has
 * worked. The site is the only witness that needs no credential of Vercel's: `/api/health` reads the date out of the
 * file its deployment carries, so a build that failed, was skipped or was never queued all look the same here — the
 * old date, until the time runs out.
 */
export interface AwaitServedOptions {
  /** When the published catalogue last read a feed. */
  published: Date
  /** What the site says now. Throws when it does not answer. */
  lastIndexedAt: () => Promise<string | null>
  now: () => number
  sleep: (ms: number) => Promise<void>
  timeoutMs: number
  intervalMs: number
}

export interface Served {
  served: boolean
  /** The last thing the site said: a date, or why there was none. */
  last: string
}

export async function awaitServed(options: AwaitServedOptions): Promise<Served> {
  const deadline = options.now() + options.timeoutMs

  for (;;) {
    let last: string
    try {
      last = (await options.lastIndexedAt()) ?? 'no catalogue'
    } catch (error) {
      last = error instanceof Error ? error.message : String(error)
    }

    // Later is as good: a newer run has overtaken this one. Text that is not a date compares as NaN, which is false.
    if (Date.parse(last) >= options.published.getTime()) {
      return { served: true, last }
    }
    if (options.now() >= deadline) {
      return { served: false, last }
    }
    await options.sleep(options.intervalMs)
  }
}
