import { configure } from '@testing-library/react'
import { ASYNC_UTIL_TIMEOUT } from '@altshelf/vitest-config/jsdom'

configure({ asyncUtilTimeout: ASYNC_UTIL_TIMEOUT })

// jsdom has no Web Animations, and UI SDK nudges a sheet that refuses to close with one. It ends at once: `finished`
// settles, so whatever waits on it goes on. Without it the call throws outside any test and fails the run.
Element.prototype.animate ??= function animate() {
  const animation = Object.assign(new EventTarget(), {
    cancel: () => undefined,
    finish: () => undefined,
    pause: () => undefined,
    commitStyles: () => undefined,
    onfinish: null,
    playState: 'finished'
  })

  return Object.assign(animation, { finished: Promise.resolve(animation) }) as unknown as Animation
}
