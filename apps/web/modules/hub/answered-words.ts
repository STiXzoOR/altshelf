/**
 * The words the results on the page answer: none is `''`, and `null` is a search that was not answered.
 *
 * The results tell the page's title, which is in another part of the page and is no parent of theirs. `undefined` where
 * there are no results on the page, and on the server.
 */
type Answered = string | null | undefined

let current: Answered
const listeners = new Set<() => void>()

export const answeredWords = {
  get: (): Answered => current,
  set: (words: Answered): void => {
    if (words !== current) {
      current = words
      listeners.forEach((listener) => listener())
    }
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
}
