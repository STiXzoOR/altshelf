'use client'

import type { StoreId } from '@altshelf/constants/catalog'
import { Button } from '@altshelf/ui/components/button'
import { useStore } from '@/hooks/use-store'

/**
 * What stands on a header in the place of Get when the reader's store can install no copy (redesign §7.1): the line that
 * says so, and the stores that can, each a switch to it. One is named in full; more are their names alone, because the
 * line and the row say what they are.
 */
interface NotForYourStoreProps {
  /** "Not available on SideStore". */
  line: string
  stores: readonly SwitchTarget[]
}

interface SwitchTarget {
  id: StoreId
  name: string
  /** "Switch to AltStore PAL". */
  switchLabel: string
}

export function NotForYourStore(props: NotForYourStoreProps) {
  const [, setStore] = useStore()
  const isOnlyOne = props.stores.length === 1

  return (
    <div
      data-slot='not-for-your-store'
      className='flex flex-wrap items-center gap-x-3 gap-y-2.5 phone:justify-center phone:gap-x-2'
    >
      <p className='text-body phone:w-full phone:text-center'>{props.line}</p>
      {props.stores.map((store) => (
        <Button
          key={store.id}
          data-slot='store-switch'
          variant='glass'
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
