'use client'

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
 * platform and five stores, so the lockup reads "AltShelf for AltStore PAL ⌄" and the menu chooses the reader's
 * store. Choosing writes the cookie and asks for the page again (ADR 0048); nothing is hidden here.
 *
 * It lies on glass, over a page of any brightness, so its words are the label colour and the store is said in weight: the
 * key colour is short of AA there.
 *
 * The menu is UI SDK's, through the registry's dropdown-menu: roving focus, typeahead, the arrow keys and
 * `menuitemradio` come from the primitive. The trigger's visible words are the connective and the current store;
 * its accessible name carries the menu's label first, so a reader hears what the control is before what it says.
 */
export interface StoreMenuOption extends SegmentedOption<StoreFilter> {
  /** The store's words after the connective, where they are not its name: "every store". */
  inPhrase?: string
}

interface StoreMenuProps {
  /** What the menu chooses, for a reader: "Store". */
  label: string
  /** The word between the site's name and the store's: "for". A prop, never a literal — §18. */
  connective?: string | undefined
  options: readonly StoreMenuOption[]
  className?: string | undefined
}

export function StoreMenu(props: StoreMenuProps) {
  const [store, setStore] = useStore()

  const current = props.options.find((option) => option.value === store) ?? props.options[0]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot='store-menu-trigger'
        className={cn(
          // 21px drawn; the rest of the target reaches past it, and under a finger the row itself is 44.
          'relative inline-flex min-w-0 items-center gap-1 rounded-sm py-0.5 text-callout whitespace-nowrap text-foreground outline-none after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[""] focus-visible:ring-3 focus-visible:ring-ring/30 any-pointer-coarse:min-h-11',
          props.className
        )}
      >
        <span className='sr-only'>{props.label}: </span>
        {props.connective === undefined ? null : (
          <span data-slot='store-menu-connective' className='text-foreground/75'>
            {`${props.connective} `}
          </span>
        )}
        <span data-slot='store-menu-value' className='truncate font-semibold text-foreground'>
          {props.connective === undefined ? current?.label : (current?.inPhrase ?? current?.label)}
        </span>
        <Icon icon={ArrowDown01Icon} size={13} strokeWidth={2.6} className='text-foreground/75' />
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
