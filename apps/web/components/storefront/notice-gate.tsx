'use client'

import * as React from 'react'
import { InformationCircleIcon } from '@hugeicons/core-free-icons'
import { useIsClient, useLocalStorage } from 'usehooks-ts'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'

type Notice = 'unverified' | 'nsfw' | 'tweaked' | 'jailbreak'

/**
 * One quiet line under the ribbon (spec §9, rewritten 2026-09-07): the info glyph, one sentence in the callout role
 * and the secondary label, and a "Got it" control.
 *
 * The sentence explains every label class the page carries — that nobody reviewed the publisher, what a flag means
 * — so one line covers them all, and dismissing it records them all in `localStorage.notices`: a reader sees each
 * explanation once. A stored value that cannot be read is nothing dismissed, so a corrupted store shows the line rather
 * than throwing on mount.
 *
 * The line is in the page the server sends, so nothing below it moves when the script comes. The boot script puts what has
 * been dismissed on the document (`preference-script.tsx`), and the stylesheet hides the line by it before the first
 * paint. A page without a line keeps no room for one.
 */
interface NoticeGateProps {
  /** The label classes the sentence explains, all recorded on Got it. */
  notices: readonly Notice[]
  /** The one sentence. */
  children: React.ReactNode
  dismissLabel: string
  onDismiss?: () => void
  className?: string | undefined
}

/** Until the script has read the store, a line is there for each class of its own that the document does not have. */
const UNTIL_READ: Readonly<Record<Notice, string>> = {
  unverified: '[html:not([data-dismissed~=unverified])_&]:block',
  nsfw: '[html:not([data-dismissed~=nsfw])_&]:block',
  tweaked: '[html:not([data-dismissed~=tweaked])_&]:block',
  jailbreak: '[html:not([data-dismissed~=jailbreak])_&]:block'
}

export function NoticeGate(props: NoticeGateProps) {
  const isClient = useIsClient()
  const [dismissed, setDismissed] = useLocalStorage<string[]>('notices', [], { initializeWithValue: false })
  const [wasPressed, setWasPressed] = React.useState(false)
  const placeRef = React.useRef<HTMLDivElement>(null)
  const pending = props.notices.filter((notice) => !dismissed.includes(notice))
  const isOpen = !isClient || pending.length > 0

  if (!isOpen && !wasPressed) {
    return null
  }

  const dismiss = () => {
    const all = [...dismissed, ...pending]
    placeRef.current?.focus({ preventScroll: true })
    setWasPressed(true)
    setDismissed(all)
    // For the next page, which is drawn before it has read the store.
    document.documentElement.dataset['dismissed'] = all.join(' ')
    props.onDismiss?.()
  }

  return (
    // It stays when the line goes, to take the focus from the button. Out of the flow then, so it leaves no gap.
    <div
      ref={placeRef}
      data-slot='notice-place'
      tabIndex={-1}
      className={cn(
        'outline-none empty:absolute',
        !isClient && ['hidden', props.notices.map((notice) => UNTIL_READ[notice])]
      )}
    >
      {isOpen ? (
        <div
          data-slot='notice-gate'
          data-notices={props.notices.join(' ')}
          className={cn('flex items-start gap-2', props.className)}
        >
          <span data-slot='notice-gate-icon' aria-hidden='true' className='mt-px shrink-0 text-muted-foreground'>
            <Icon icon={InformationCircleIcon} size={16} strokeWidth={2} />
          </span>
          <p data-slot='notice-gate-text' className='min-w-0 flex-1 text-callout text-muted-foreground'>
            {props.children}
          </p>
          <button
            type='button'
            data-slot='notice-gate-dismiss'
            className='shrink-0 rounded-xs text-callout font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
            onClick={dismiss}
          >
            {props.dismissLabel}
          </button>
        </div>
      ) : null}
    </div>
  )
}
