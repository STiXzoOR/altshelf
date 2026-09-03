'use client'

import * as React from 'react'

/**
 * Copies text and says so for a moment.
 *
 * usehooks-ts ships `useCopyToClipboard`, which returns the text that was copied and nothing about when. A copy
 * button needs the acknowledgement — "Copied", then back to "Copy" — because the clipboard itself gives no
 * feedback at all, and without it the reader presses twice. That flag, and its expiry, is the whole difference.
 *
 * `supported` exists because the Clipboard API is absent over plain HTTP and in some embedded browsers, and a
 * button that silently does nothing is worse than one that was never offered.
 */
const ACKNOWLEDGEMENT_MS = 2000

interface Copy {
  copy: (text: string) => Promise<boolean>
  copied: boolean
  supported: boolean
}

export function useCopy(): Copy {
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current)
      }
    },
    []
  )

  const copy = async (text: string) => {
    if (navigator.clipboard === undefined) {
      return false
    }
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // A refusal is the browser's answer, not an error to surface: the reader denied permission or the document
      // lost focus mid-gesture. Reporting failure by staying silent is what the button already does.
      return false
    }
    setCopied(true)
    if (timer.current !== null) {
      clearTimeout(timer.current)
    }
    timer.current = setTimeout(() => setCopied(false), ACKNOWLEDGEMENT_MS)
    return true
  }

  return { copy, copied, supported: navigator.clipboard !== undefined }
}
