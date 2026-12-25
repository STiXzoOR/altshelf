import { whenLifted } from './finger.ts'

/** Safari has no `requestIdleCallback`. By then a page has hydrated and painted. */
const SETTLED_MS = 1000

/** Runs it once the page has nothing better to do and no finger is on it, and returns what takes that back. */
export function whenIdle(run: () => void): () => void {
  let forget = () => {}
  const onIdle = () => {
    forget = whenLifted(run)
  }

  if (typeof window.requestIdleCallback === 'function') {
    const request = window.requestIdleCallback(onIdle)
    return () => {
      window.cancelIdleCallback(request)
      forget()
    }
  }

  const timer = window.setTimeout(onIdle, SETTLED_MS)
  return () => {
    window.clearTimeout(timer)
    forget()
  }
}
