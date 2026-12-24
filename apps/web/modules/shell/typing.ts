'use client'

import * as React from 'react'

let isBeingFilledIn = false
let waiting: (() => void)[] = []

/** Does this now, or once the form that somebody is filling in has gone: a page brought again would empty it. */
export function whenNotTyping(work: () => void): void {
  if (isBeingFilledIn) {
    waiting.push(work)
    return
  }
  work()
}

/**
 * Outside the hook on purpose. Inside it the React Compiler reads `waiting` where `work` is called, which is after it was
 * emptied, and the work is lost. Only a build shows that.
 */
function letGo(): void {
  const work = waiting
  isBeingFilledIn = false
  waiting = []
  for (const one of work) {
    one()
  }
}

/** For a form: from the first letter until it has gone, even where every letter has been taken out again. */
export function useTyping(isTyping: boolean): void {
  React.useEffect(() => {
    if (isTyping) {
      isBeingFilledIn = true
    }
  }, [isTyping])

  React.useEffect(() => letGo, [])
}
