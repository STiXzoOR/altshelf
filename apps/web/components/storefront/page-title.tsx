import type * as React from 'react'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { BackLink, type BackTarget } from '@/components/storefront/back-link'

/**
 * The inset of a page's title block, for the pages that open with one: the gutter, which clears a notch. The room above
 * the title is the title's own.
 */
export const PAGE_TITLE_INSET = 'px-(--gutter)'

/**
 * Where the title starts, from the top of the room the chrome leaves (`CONTENT_CLEARANCE`): 20px from the top of an
 * iPhone's screen or 8 under its clock, 96 from the top of an iPad's, which has a bar there, and 36 on a desktop.
 */
export const PAGE_TITLE_TOP =
  'phone:pt-[max(var(--spacing)*2,calc(var(--spacing)*5-env(safe-area-inset-top)))] tablet:pt-1 desktop:pt-9'

/**
 * A word that is wider than the room beside the pill takes a hyphen, or it would run under it: "Dienstprogramme" on a
 * narrow phone. Twelve letters and six on either side leave every other title as it is. Safari has its own names for it.
 */
const LONG_WORD =
  'hyphens-auto wrap-break-word [hyphenate-limit-chars:12_6_6] [-webkit-hyphenate-limit-before:6] [-webkit-hyphenate-limit-after:6]'

/**
 * Every hub page's large title (spec §20.6), at the `large-title` role on every device, so it names no size.
 *
 * The lede sits under it at body size in the secondary label. The accessory is the store pill, at the end of the title
 * itself on a phone and an iPad; a desktop has the switcher in its sidebar. It is given what the title leaves, so it is
 * the first to give way.
 *
 * It is a server component with no state.
 */
interface PageTitleProps {
  /** Text, or what writes it. */
  title: React.ReactNode
  /** One short line over the title: the day, on Today. */
  eyebrow?: string | undefined
  /** One sentence under the title, in the caller's words. */
  lede?: string
  /** The store pill. */
  accessory?: React.ReactNode
  /**
   * The page above this one, for a page that is under another. It stands above the title, where the longest German
   * category has the whole row, and a desktop has none: its sidebar says where the reader is.
   */
  back?: BackTarget | undefined
  className?: string | undefined
}

export function PageTitle(props: PageTitleProps) {
  const hasAccessory = props.accessory !== undefined

  return (
    <header data-slot='page-title' className={cn('min-w-0 pb-2.75', PAGE_TITLE_TOP, props.className)}>
      {props.back === undefined ? null : (
        <BackLink
          {...props.back}
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon' }),
            'mb-2 size-11 rounded-full material-glass hover:bg-transparent focus-visible:ring-inset desktop:hidden'
          )}
        />
      )}
      {props.eyebrow === undefined ? null : (
        <p
          data-slot='page-title-eyebrow'
          className='text-callout font-semibold tracking-[0.02em] text-muted-foreground uppercase'
        >
          {props.eyebrow}
        </p>
      )}
      <div data-slot='page-title-row' className='flex items-end gap-4'>
        <h1
          data-slot='page-title-heading'
          className={cn('min-w-0 text-large-title font-bold', hasAccessory && LONG_WORD)}
        >
          {props.title}
        </h1>
        {hasAccessory ? (
          <div
            data-slot='page-title-accessory'
            className='@container/accessory mb-0.5 flex shrink-0 grow basis-15 justify-end desktop:hidden'
          >
            {props.accessory}
          </div>
        ) : null}
      </div>
      {props.lede === undefined ? null : (
        <p data-slot='page-title-lede' className='mt-1 text-body text-muted-foreground'>
          {props.lede}
        </p>
      )}
    </header>
  )
}
