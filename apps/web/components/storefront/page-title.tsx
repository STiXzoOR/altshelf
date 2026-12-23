import type * as React from 'react'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * Every hub page's large title — `apps.apple.com`'s `.header-container` (spec §20.6).
 *
 * The App Store's page title is bold with 11px above and below it, at every width its sidebar shows; on a phone
 * and a tablet it is iOS's large title, and the chrome's nav bar takes it over as it scrolls away.
 * Both are the `large-title` role, so the component names neither size. The lede sits under it at body size in
 * the secondary label. The trailing control — a search field, a filter — sits beside the title from `sm` and under
 * it on a phone, which has no room beside a large title for a field. The accessory is a round button, and stands at the
 * end of the title itself on every device, where the App Store has the account.
 *
 * It is a server component with no state: the chrome owns the sentinel that decides when the nav bar takes over,
 * exactly as it does for a storefront's hero, so there is one mechanism and two chromes.
 */
/**
 * The inset of a page's title block, for the pages that open with one: the gutter, which clears a notch, and nothing
 * above the title — the header's own 11px is the whole distance from the top of the page's room to the `h1`.
 */
export const PAGE_TITLE_INSET = 'px-(--gutter)'

interface PageTitleProps {
  title: string
  /** One sentence under the title, in the caller's words. */
  lede?: string
  /** A control that belongs to the page: the search field on browse, the submit link on the directory. */
  trailing?: React.ReactNode
  /** A round control at the end of the title itself, on every device: Today's settings. */
  accessory?: React.ReactNode
  className?: string | undefined
}

export function PageTitle(props: PageTitleProps) {
  const heading = (
    <h1 data-slot='page-title-heading' className='min-w-0 text-large-title font-bold'>
      {props.title}
    </h1>
  )

  return (
    <header
      data-slot='page-title'
      className={cn(
        'flex flex-col gap-4 py-2.75 sm:flex-row sm:items-end sm:justify-between sm:gap-6',
        props.className
      )}
    >
      <div className={cn('min-w-0', props.accessory !== undefined && 'flex-1')}>
        {props.accessory === undefined ? (
          heading
        ) : (
          <div data-slot='page-title-row' className='flex items-center justify-between gap-4'>
            {heading}
            {/* Taller than the title's own line, so it takes none of its height from the page. */}
            <div data-slot='page-title-accessory' className='-my-1 shrink-0'>
              {props.accessory}
            </div>
          </div>
        )}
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
