'use client'

import { useLocalStorage } from 'usehooks-ts'

/**
 * A reader's choice, remembered in localStorage.
 *
 * `initializeWithValue: false` is the whole reason this wrapper exists rather than usehooks-ts being called
 * directly. Without it the first client render reads localStorage, the server render could not, and a stored value
 * that differs from the fallback makes React discard the server's HTML and re-render the tree. That costs one
 * render either way; this way it is the cheap one, and there is no flash of the wrong answer inside a hydration
 * error.
 *
 * §7.3 routes every preference through here rather than through a cookie, because a cookie read makes the page
 * dynamic and §7.2's shell is static.
 */
export function usePreference<T extends string>(key: string, fallback: T): [T, (value: T) => void] {
  const [value, setValue] = useLocalStorage<T>(key, fallback, { initializeWithValue: false })

  return [value, setValue]
}
