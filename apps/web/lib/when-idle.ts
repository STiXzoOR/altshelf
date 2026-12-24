/** Safari has no `requestIdleCallback`. By then a page has hydrated and painted. */
const SETTLED_MS = 1000

/** Runs it once the page has nothing better to do, and returns what takes that back. */
export function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const request = window.requestIdleCallback(run)
    return () => window.cancelIdleCallback(request)
  }

  const timer = window.setTimeout(run, SETTLED_MS)
  return () => window.clearTimeout(timer)
}
