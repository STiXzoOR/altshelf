import type * as React from 'react'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * Every hub page's large title (§19.6).
 *
 * On a phone it is iOS's large title, and the chrome's nav bar takes it over as it scrolls away; from `lg` it is
 * `apps.apple.com`'s page title, smaller and with the trailing control — a search field, a filter — beside it on
 * the same line. Below `lg` the control sits under the title, because a phone has no room beside a large title
 * for anything.
 *
 * It is a server component with no state: the chrome owns the sentinel that decides when the nav bar takes over,
 * exactly as it does for a storefront's hero, so there is one mechanism and two chromes.
 */
interface PageTitleProps {
  title: string
  /** One sentence under the title, in the caller's words. */
  lede?: string
  /** A control that belongs to the page: the search field on browse, the submit link on the directory. */
  trailing?: React.ReactNode
  className?: string | undefined
}

export function PageTitle(props: PageTitleProps) {
  return (
    <header
      data-slot='page-title'
      className={cn('flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-6', props.className)}
    >
      <div className='min-w-0'>
        <h1 data-slot='page-title-heading' className='text-4xl font-bold tracking-tight lg:text-2xl'>
          {props.title}
        </h1>
        {props.lede === undefined ? null : (
          <p data-slot='page-title-lede' className='mt-1 text-base text-muted-foreground lg:text-sm'>
            {props.lede}
          </p>
        )}
      </div>
      {props.trailing === undefined ? null : (
        <div data-slot='page-title-trailing' className='flex shrink-0 lg:w-80 lg:justify-end'>
          {props.trailing}
        </div>
      )}
    </header>
  )
}
