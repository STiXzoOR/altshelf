import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import type { StoreMenuOption } from '@/components/storefront/store-menu'

/** What the button is drawn with, before the menu has come and after, so nothing moves as it does. */
export const storeMenuTrigger = (className: string | undefined): string =>
  cn(
    // 21px drawn; the rest of the target reaches past it, and under a finger the row itself is 44.
    'relative inline-flex min-w-0 items-center gap-1 rounded-sm py-0.5 text-callout whitespace-nowrap text-foreground outline-none after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[""] focus-visible:ring-2 focus-visible:ring-ring any-pointer-coarse:min-h-11',
    className
  )

interface StoreMenuWordsProps {
  label: string
  connective?: string | undefined
  current: StoreMenuOption | undefined
}

export function StoreMenuWords(props: StoreMenuWordsProps) {
  const current = props.current

  return (
    <>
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
    </>
  )
}
