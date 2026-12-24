'use client'

import * as React from 'react'
import { subscribeToStore } from '@/modules/shell/store-memory'

/** Where the reader was when the store changed, until the page that brings has come. */
let switchedAt: string | undefined
let say: (words: string) => void = () => undefined

/**
 * What a store switch has to say on the page it brings, which is a page made anew: a region of its own would come with
 * its words in it, and be read out by nobody. This one stands in the layout, and outlives the page.
 */
export function StoreNews() {
  const [words, setWords] = React.useState('')

  React.useEffect(() => {
    say = setWords

    return subscribeToStore(() => {
      switchedAt = window.location.pathname
      setWords('')
    })
  }, [])

  return (
    <p role='status' data-slot='store-news' className='sr-only'>
      {words}
    </p>
  )
}

interface SwitchNewsProps {
  words: string
}

/** `useStoreNews`, for a page that is made on the server. */
export function SwitchNews(props: SwitchNewsProps) {
  useStoreNews(props.words)

  return null
}

/** Reads this out where it is on the page because the store has just changed, and not where a reader opened the page. */
export function useStoreNews(words: string): void {
  React.useEffect(() => {
    if (switchedAt === window.location.pathname) {
      say(words)
    }
    switchedAt = undefined

    // Its page has gone. The next one's words, where it has some, come after this.
    return () => say('')
  }, [words])
}
