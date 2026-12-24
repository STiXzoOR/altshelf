/**
 * Runs it once, when the page is next hidden, and returns what takes that back.
 *
 * It is the only sign a page gets that its link opened an app: the app comes to the front, and the page goes behind it.
 */
export function whenHidden(run: () => void): () => void {
  function onChange(): void {
    if (document.visibilityState === 'hidden') {
      stop()
      run()
    }
  }
  function stop(): void {
    document.removeEventListener('visibilitychange', onChange)
  }

  document.addEventListener('visibilitychange', onChange)
  return stop
}
