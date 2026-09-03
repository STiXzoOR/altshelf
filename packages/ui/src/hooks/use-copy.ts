'use client'

import * as React from 'react'
import { useCopyToClipboard, useTimeout } from 'usehooks-ts'

/**
 * Copies text and says so for a moment.
 *
 * `useCopyToClipboard` does the writing and reports whether it worked. What it does not give a button is the
 * acknowledgement — "Copied", then back to "Copy" — and without one the reader presses twice, because the
 * clipboard itself offers no feedback at all. That flag is the only thing owned here; `useTimeout` clears it and
 * handles its own teardown.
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
  const [, copyToClipboard] = useCopyToClipboard()
  const [copied, setCopied] = React.useState(false)

  useTimeout(() => setCopied(false), copied ? ACKNOWLEDGEMENT_MS : null)

  const copy = async (text: string) => {
    const written = await copyToClipboard(text)
    setCopied(written)
    return written
  }

  return {
    copy,
    copied,
    supported: typeof navigator !== 'undefined' && navigator.clipboard !== undefined
  }
}
