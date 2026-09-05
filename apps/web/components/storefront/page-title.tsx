import type * as React from 'react'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * Every hub page's large title — `apps.apple.com`'s `.header-container` (spec §20.6).
 *
 * The App Store's page title is 26px bold with 11px above and below it, and the same at every width its
 * sidebar shows; on a phone it is iOS's large title, and the chrome's nav bar takes it over as it scrolls away.
 * Both are the `large-title` role, so the component names neither size. The lede sits under it at body size in
 * the secondary label. The trailing control — a search field, a filter — sits beside the title from `sm` and under
 * it on a phone, which has no room beside a large title for anything.
 *
 * It is a server component with no state: the chrome owns the sentinel that decides when the nav bar takes over,
 * exactly as it does for a storefront's hero, so there is one mechanism and two chromes.
 */
/**
 * The inset of a page's title block, for the nine pages that open with one: the App Store's gutters (16 on a phone,
 * 24 from `sm`, 40 from `lg`), 4px under the phone's bar, and nothing above the title from `sm` — the header's own
 * 11px is the whole distance from the top of the column to the `h1`, as on `apps.apple.com`.
 */
export const PAGE_TITLE_INSET = 'px-4 pt-1 sm:px-6 sm:pt-0 lg:px-10'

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
      className={cn(
        'flex flex-col gap-4 py-2.75 sm:flex-row sm:items-end sm:justify-between sm:gap-6',
        props.className
      )}
    >
      <div className='min-w-0'>
        <h1 data-slot='page-title-heading' className='text-large-title font-bold'>
          {props.title}
        </h1>
        {props.lede === undefined ? null : (
          <p data-slot='page-title-lede' className='mt-1 text-body text-muted-foreground'>
            {props.lede}
          </p>
        )}
      </div>
      {props.trailing === undefined ? null : (
        <div data-slot='page-title-trailing' className='flex shrink-0 sm:w-80 sm:justify-end'>
          {props.trailing}
        </div>
      )}
    </header>
  )
}
