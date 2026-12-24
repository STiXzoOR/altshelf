import type * as React from 'react'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { SECTION_LINK } from '@/components/storefront/section-link-style'

/**
 * A section's title row: the title, and at its end the link that opens the whole list, in the key colour.
 *
 * The link's accessible name carries the section's title after its own words. A page with six shelves otherwise offers a
 * reader six links all called "See All", which says nothing about where any of them go.
 */
interface SectionHeaderProps {
  title: string
  /** One line under the title — "What to stream, play, and enjoy" — in the caller's words. */
  lede?: string | undefined
  /** Where the fuller list is. Omit when the shelf is everything there is. */
  href?: string
  /** The link's visible words. Required with `href` — §18 keeps them out of the component. */
  linkLabel?: string
  /** What stands there instead, for a link that does more than lead there. It takes `SECTION_LINK`. */
  link?: React.ReactNode
  /** The heading level this section sits at in the page's outline. */
  level?: 1 | 2 | 3 | 4
  id?: string
  className?: string
}

export function SectionHeader(props: SectionHeaderProps) {
  const Heading = `h${props.level ?? 2}` as const

  return (
    <div data-slot='section-header' className={cn('mb-3.25 flex flex-col', props.className)}>
      <div data-slot='section-header-row' className='flex items-baseline justify-between gap-4'>
        <Heading id={props.id} data-slot='section-header-title' className='min-w-0 text-title-2 font-bold text-balance'>
          {props.title}
        </Heading>
        {props.href === undefined || props.linkLabel === undefined ? null : (
          <IntentLink data-slot='section-header-link' href={props.href} className={SECTION_LINK}>
            {props.linkLabel} <span className='sr-only'>{props.title}</span>
          </IntentLink>
        )}
        {props.link}
      </div>
      {props.lede === undefined ? null : (
        <p data-slot='section-header-lede' className='mt-0.75 text-body text-muted-foreground'>
          {props.lede}
        </p>
      )}
    </div>
  )
}
