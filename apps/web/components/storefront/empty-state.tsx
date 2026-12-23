import type * as React from 'react'
import type { IconSvgElement } from '@hugeicons/react'
import { buttonVariants } from '@altshelf/ui/components/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@altshelf/ui/components/empty'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * What a list says when it has nothing in it.
 *
 * Every string is the caller's. An empty state is the one place where the words carry the whole meaning — "no
 * apps here" and "nothing matched your search" are different situations with the same layout — so the component
 * owns none of them.
 */
interface EmptyStateProps {
  title: string
  body: string
  icon?: IconSvgElement
  /** Where a reader can go instead. Omit when there is nowhere useful. */
  actionHref?: string
  actionLabel?: string
  /** A control that is not a link — an install sheet's trigger. Rendered where the link would be. */
  action?: React.ReactNode
  className?: string | undefined
}

export function EmptyState(props: EmptyStateProps) {
  return (
    <Empty data-slot='empty-state' className={props.className}>
      <EmptyHeader>
        {props.icon === undefined ? null : (
          <EmptyMedia variant='icon'>
            <Icon icon={props.icon} size={24} />
          </EmptyMedia>
        )}
        <EmptyTitle>{props.title}</EmptyTitle>
        <EmptyDescription>{props.body}</EmptyDescription>
      </EmptyHeader>
      {props.actionHref === undefined || props.actionLabel === undefined ? null : (
        <EmptyContent>
          <IntentLink href={props.actionHref} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
            {props.actionLabel}
          </IntentLink>
        </EmptyContent>
      )}
      {props.action === undefined ? null : <EmptyContent>{props.action}</EmptyContent>}
    </Empty>
  )
}
