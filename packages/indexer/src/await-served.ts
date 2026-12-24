/**
 * Waits for the site to serve the catalogue a run published, from the deployment that was made for it.
 *
 * Freshness is a deployment (ADR 0044), and the site is the only witness that needs no credential of Vercel's:
 * `/api/health` reads the date out of the file its deployment carries and says which deployment it is. The date alone is not
 * enough after a push, where the deployment before carries the same catalogue. One that never took the domain looks the same
 * here as one that failed: the old answer, until the time runs out.
 */

/** The part of `/api/health` this reads. A deployment Vercel built has no name of ours. */
export interface Health {
  lastIndexedAt: string | null
  deployment?: string
}

export interface AwaitServedOptions {
  /** When the published catalogue last read a feed. */
  published: Date
  /** The deployment that has to serve it, or any when there is none to wait for. */
  deployment?: string
  /** What the site says now. Throws when it does not answer. */
  health: () => Promise<Health>
  now: () => number
  sleep: (ms: number) => Promise<void>
  timeoutMs: number
  intervalMs: number
}

export interface Served {
  served: boolean
  /** The last thing the site said: a date and whose it is, or why there was none. */
  last: string
}

export async function awaitServed(options: AwaitServedOptions): Promise<Served> {
  const deadline = options.now() + options.timeoutMs

  for (;;) {
    let last: string
    try {
      const answer = await options.health()
      last = answer.lastIndexedAt ?? 'no catalogue'
      if (answer.deployment !== undefined) {
        last += `, from the deployment ${answer.deployment}`
      }

      // Later is as good: a newer run has overtaken this one. No date compares as NaN, which is false.
      const hasCatalogue = Date.parse(answer.lastIndexedAt ?? '') >= options.published.getTime()
      if (hasCatalogue && (options.deployment === undefined || answer.deployment === options.deployment)) {
        return { served: true, last }
      }
    } catch (error) {
      last = error instanceof Error ? error.message : String(error)
    }

    if (options.now() >= deadline) {
      return { served: false, last }
    }
    await options.sleep(options.intervalMs)
  }
}
