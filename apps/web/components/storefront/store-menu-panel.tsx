'use client'

import type * as React from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@altshelf/ui/components/dropdown-menu'
import { Icon } from '@altshelf/ui/components/icon'
import type { StoreMenuProps } from '@/components/storefront/store-menu'
import { storeMenuTrigger, StoreMenuWords } from '@/components/storefront/store-menu-words'
import type { StoreFilter } from '@/hooks/use-store'

/**
 * The switcher once its menu is there (`store-menu.tsx`).
 *
 * The menu is UI SDK's, through the registry's dropdown-menu: roving focus, typeahead, the arrow keys and
 * `menuitemradio` come from the primitive.
 */
interface StoreMenuPanelProps extends Omit<StoreMenuProps, 'failed'> {
  store: StoreFilter
  onChoose: (store: StoreFilter) => void
  triggerRef: React.RefObject<HTMLButtonElement | null>
}

export function StoreMenuPanel(props: StoreMenuPanelProps) {
  const store = props.store

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        ref={props.triggerRef}
        data-slot='store-menu-trigger'
        className={storeMenuTrigger(props.className)}
      >
        <StoreMenuWords
          label={props.label}
          connective={props.connective}
          current={props.options.find((option) => option.value === store) ?? props.options[0]}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent data-slot='store-menu' align='start'>
        <DropdownMenuRadioGroup
          value={store}
          onValueChange={(value) => {
            const chosen = props.options.find((option) => option.value === value)
            if (chosen !== undefined) {
              props.onChoose(chosen.value)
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
