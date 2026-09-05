'use client'

import * as React from 'react'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@altshelf/ui/components/dropdown-menu'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import type { SegmentedOption } from '@/components/storefront/segmented'
import { type StoreFilter, useStore } from '@/hooks/use-store'

/**
 * The store filter as the sidebar's lockup menu — `apps.apple.com`'s platform switcher (spec §20.5).
 *
 * The App Store's sidebar header reads "App Store for iPhone ⌄" and drops a menu of platforms. AltShelf has one
 * platform and three stores, so the lockup reads "AltShelf for AltStore PAL ⌄" and the menu is the store filter.
 * It writes the same two things `StoreSwitch` writes and nothing else: the preference, so the next page opens on
 * the same choice, and `html[data-store]`, so a row can hide itself in CSS (§7.3).
 *
 * The menu is Base UI's, through the registry's dropdown-menu: roving focus, typeahead, the arrow keys and
 * `menuitemradio` come from the primitive. The trigger's visible words are the connective and the current store;
 * its accessible name carries the menu's label first, so a reader hears what the control is before what it says.
 */
interface StoreMenuProps {
  /** What the menu chooses, for a reader: "Store". */
  label: string
  /** The word between the site's name and the store's: "for". A prop, never a literal — §18. */
  connective?: string | undefined
  options: readonly SegmentedOption<StoreFilter>[]
  className?: string | undefined
}

export function StoreMenu(props: StoreMenuProps) {
  const [store, setStore] = useStore()

  React.useEffect(() => {
    document.documentElement.dataset.store = store
  }, [store])

  const current = props.options.find((option) => option.value === store) ?? props.options[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot='store-menu-trigger'
        className={cn(
          'inline-flex min-w-0 items-center gap-1 rounded-xs text-title-2 whitespace-nowrap text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
          props.className
        )}
      >
        <span className='sr-only'>{props.label}: </span>
        {props.connective === undefined ? null : (
          <span data-slot='store-menu-connective'>{`${props.connective} `}</span>
        )}
        <span data-slot='store-menu-value' className='truncate'>
          {current?.label}
        </span>
        <Icon icon={ArrowDown01Icon} size={12} strokeWidth={2} className='shrink-0 text-muted-foreground' />
      </DropdownMenuTrigger>
      <DropdownMenuContent data-slot='store-menu' align='start'>
        <DropdownMenuRadioGroup
          value={store}
          onValueChange={(value) => {
            const chosen = props.options.find((option) => option.value === value)
            if (chosen !== undefined) {
              setStore(chosen.value)
            }
          }}
        >
          {props.options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.icon === undefined ? null : (
                <Icon icon={option.icon} size={16} strokeWidth={2} className='text-primary' />
              )}
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
