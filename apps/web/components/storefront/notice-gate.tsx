'use client'

import * as React from 'react'
import { Cancel01Icon, InformationCircleIcon } from '@hugeicons/core-free-icons'
import { useIsClient, useLocalStorage } from 'usehooks-ts'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * Shows a notice once per label class, and never again once it has been dismissed.
 *
 * Nothing renders during the server pass or before the stored value has been read. That costs the notice one
 * frame and buys the absence of the opposite failure: a reader who dismissed it last week seeing it flash on
 * every page load while localStorage is consulted.
 *
 * `useLocalStorage` also decides what a corrupted value means. It answers with the fallback rather than throwing,
 * so a reader whose storage is unreadable sees the notice again — which is the safe direction for a content
 * warning to fail in.
 *
 * It sits under the hero, inside the page, as the App Store's own notices under a product hero do, and leads with
 * a glyph so a reader scanning the page sees a notice before reading it.
 */
interface NoticeGateProps {
  /** The label class this notice covers — one of the registry's flags. */
  notice: string
  children: React.ReactNode
  /** What the dismiss control is called. */
  dismissLabel?: string
  onDismiss?: () => void
  className?: string | undefined
}

export function NoticeGate(props: NoticeGateProps) {
  const isClient = useIsClient()
  const [dismissed, setDismissed] = useLocalStorage<string[]>('notices', [], { initializeWithValue: false })

  if (!isClient || dismissed.includes(props.notice)) {
    return null
  }

  return (
    <div
      data-slot='notice-gate'
      data-notice={props.notice}
      className={cn('flex items-start gap-3 rounded-2xl bg-card p-4 text-sm', props.className)}
    >
      <span data-slot='notice-gate-icon' aria-hidden='true' className='mt-px shrink-0 text-muted-foreground'>
        <Icon icon={InformationCircleIcon} size={18} strokeWidth={2} />
      </span>
      <div className='min-w-0 flex-1 self-center'>{props.children}</div>
      <Button
        variant='ghost'
        size='icon-sm'
        aria-label={props.dismissLabel ?? 'Dismiss'}
        onClick={() => {
          setDismissed([...dismissed, props.notice])
          props.onDismiss?.()
        }}
      >
        <Icon icon={Cancel01Icon} size={16} />
      </Button>
    </div>
  )
}
