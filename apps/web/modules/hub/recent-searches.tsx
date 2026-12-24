'use client'

import * as React from 'react'
import { Clock01Icon } from '@hugeicons/core-free-icons'
import { Button, buttonVariants } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { useRecentSearches } from '@/hooks/use-recent-searches'
import { Link } from '@/i18n/navigation'
import { resultHref } from '@/modules/hub/result-href'

/**
 * What the reader searched for last, on the Search tab. Each is the search again.
 *
 * They are on the device alone, so the server renders none and they arrive with the script. The links fetch nothing before
 * they are pressed: a page asked for in advance would tell the server what a reader once looked for.
 */
interface RecentSearchesProps {
  /** The section's heading, rendered on the server: it is the page's, and nothing in it needs a script. */
  heading: React.ReactNode
  label: string
  clearLabel: string
}

export function RecentSearches(props: RecentSearchesProps) {
  const searches = useRecentSearches()
  const place = React.useRef<HTMLDivElement>(null)

  return (
    // Always there, to take the focus from the button that goes away under it. Empty, it takes the page's gap back.
    <div ref={place} data-slot='recent-searches' tabIndex={-1} className='outline-none empty:-mb-8'>
      {searches.recent.length === 0 ? null : (
        <section aria-label={props.label}>
          <div className='flex items-baseline justify-between gap-4'>
            {props.heading}
            <Button
              variant='link'
              className='relative h-auto rounded-xs p-0 text-title-3 font-normal after:absolute after:-inset-x-2 after:-inset-y-3'
              onClick={() => {
                place.current?.focus()
                searches.clear()
              }}
            >
              {props.clearLabel} <span className='sr-only'>{props.label}</span>
            </Button>
          </div>
          <ul className='flex flex-wrap gap-2'>
            {searches.recent.map((query) => (
              <li key={query} className='max-w-full min-w-0'>
                <Link
                  href={resultHref(query)}
                  prefetch={false}
                  className={cn(
                    buttonVariants({ variant: 'ghost' }),
                    'relative max-w-full gap-1.5 rounded-full ps-2.5 pe-3.5 text-body font-medium material-glass after:absolute after:inset-x-0 after:-inset-y-1 hover:bg-transparent'
                  )}
                >
                  <Icon icon={Clock01Icon} size={16} strokeWidth={2} className='text-muted-foreground' />
                  <span className='truncate'>{query}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
