import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { Item, ItemContent } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/** The way on from the end of a page: a card with a glyph, what is there, and one line about it. */
interface LinkCardProps {
  href: string
  icon: IconSvgElement
  title: string
  text: string
  className?: string | undefined
}

export function LinkCard(props: LinkCardProps) {
  return (
    <Item
      data-slot='link-card'
      render={<IntentLink href={props.href} />}
      className={cn('flex-nowrap gap-3 rounded-4xl bg-card p-4 shadow-sm [a]:hover:bg-card', props.className)}
    >
      <span
        aria-hidden='true'
        className='flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary dark:bg-primary/17'
      >
        <Icon icon={props.icon} size={22} strokeWidth={2} />
      </span>
      <ItemContent className='min-w-0 gap-0'>
        <span className='text-body font-semibold'>{props.title}</span>
        <span className='text-callout text-muted-foreground'>{props.text}</span>
      </ItemContent>
      <Icon
        icon={ArrowRight01Icon}
        size={16}
        strokeWidth={2.5}
        className='shrink-0 text-muted-foreground rtl:rotate-180'
      />
    </Item>
  )
}
