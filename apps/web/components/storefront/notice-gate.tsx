'use client'

import type * as React from 'react'
import { InformationCircleIcon } from '@hugeicons/core-free-icons'
import { useIsClient, useLocalStorage } from 'usehooks-ts'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * One quiet line under the ribbon (spec §9, rewritten 2026-09-07): the info glyph, one sentence in the callout role
 * and the secondary label, and a "Got it" control.
 *
 * The sentence explains every label class the page carries — that nobody reviewed the publisher, what a flag means
 * — so one line covers them all, and dismissing it records them all in `localStorage.notices`: a reader sees each
 * explanation once. It renders on the client alone; a crawler sees the page and not the line. A stored value that
 * cannot be read is nothing dismissed, so a corrupted store shows the line rather than throwing on mount.
 */
interface NoticeGateProps {
  /** The label classes the sentence explains — `unverified`, `nsfw`, `tweaked`, `jailbreak` — all recorded on Got it. */
  notices: readonly string[]
  /** The one sentence. */
  children: React.ReactNode
  dismissLabel: string
  onDismiss?: () => void
  className?: string | undefined
}

export function NoticeGate(props: NoticeGateProps) {
  const isClient = useIsClient()
  const [dismissed, setDismissed] = useLocalStorage<string[]>('notices', [], { initializeWithValue: false })
  const pending = props.notices.filter((notice) => !dismissed.includes(notice))

  if (!isClient || pending.length === 0) {
    return null
  }

  return (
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
        className='shrink-0 rounded-xs text-callout font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/30'
        onClick={() => {
          setDismissed([...dismissed, ...pending])
          props.onDismiss?.()
        }}
      >
        {props.dismissLabel}
      </button>
    </div>
  )
}
