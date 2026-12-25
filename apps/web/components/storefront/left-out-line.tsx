'use client'

import { HelpCircleIcon } from '@hugeicons/core-free-icons'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { type StoreFilter, useStore } from '@/hooks/use-store'

/**
 * What stands under a source's apps when the reader's store leaves some out: how many are for other stores, how many
 * nobody can tell about, and a switch to where each shows. With the count over the list it is all the source has.
 */
export interface LeftOutLineProps {
  /** "36 more are for other stores". */
  line: string
  /** One is named in full; more are their names alone, because the line says what they are. */
  stores: readonly LeftOutSwitch[]
}

export interface LeftOutSwitch {
  id: StoreFilter
  name: string
  /** "Switch to AltStore PAL", or "Show every store". */
  switchLabel: string
}

export function LeftOutLine(props: LeftOutLineProps) {
  const [, setStore] = useStore()
  const isOnlyOne = props.stores.length === 1

  return (
    <div data-slot='left-out-line' className='mt-4 flex flex-wrap items-center gap-x-3 gap-y-3'>
      <p className='flex min-w-0 items-start gap-2 text-callout text-muted-foreground phone:w-full'>
        <Icon icon={HelpCircleIcon} size={16} strokeWidth={2} className='mt-px shrink-0' />
        <span className='min-w-0'>{props.line}</span>
      </p>
      {props.stores.map((store) => (
        <Button
          key={store.id}
          data-slot='left-out-switch'
          variant='pill'
          size='pill'
          aria-label={store.switchLabel}
          onClick={() => setStore(store.id)}
        >
          {isOnlyOne ? store.switchLabel : store.name}
        </Button>
      ))}
    </div>
  )
}
