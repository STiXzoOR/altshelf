import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * A section's title row, and the link that opens the whole list — `apps.apple.com`'s `.title-action-wrapper`
 * (spec §20.6).
 *
 * The App Store draws it two ways and this is both, in one element: on a phone iOS shows the title with "See all"
 * at the right; from `sm` `apps.apple.com` makes the title itself the link and follows it with a 12px chevron, 6px
 * on, that moves a pixel along the inline axis under the pointer in 210ms. So the one link wraps the title,
 * carries the See all words below `sm` and the chevron from it, and nothing decides in JavaScript — the server
 * output is right at every width and a reader meets one link either way. The title is `title-2` at 700, the lede
 * body size in the secondary label 3px beneath, and 13px separate the header from its shelf.
 *
 * That link's accessible name carries the section title as well as its own words. A page with six shelves
 * otherwise offers a reader six links all called "See all", which is a list that says nothing about where any of
 * them go.
 */
interface SectionHeaderProps {
  title: string
  /** One line under the title — "What to stream, play, and enjoy" — in the caller's words. */
  lede?: string | undefined
  /** Where the fuller list is. Omit when the shelf is everything there is. */
  href?: string
  /** The link's visible words below `sm`. Required with `href` — §18 keeps them out of the component. */
  linkLabel?: string
  /** The heading level this section sits at in the page's outline. */
  level?: 1 | 2 | 3 | 4
  id?: string
  className?: string
}

export function SectionHeader(props: SectionHeaderProps) {
  const Heading = `h${props.level ?? 2}` as const

  const title = (
    <Heading id={props.id} data-slot='section-header-title' className='text-title-2 font-bold text-balance'>
      {props.title}
    </Heading>
  )

  return (
    <div data-slot='section-header' className={cn('mb-3.25 flex flex-col', props.className)}>
      {props.href === undefined || props.linkLabel === undefined ? (
        title
      ) : (
        <Link
          data-slot='section-header-link'
          href={props.href}
          className='group/link flex items-baseline justify-between gap-4 rounded-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:inline-flex sm:items-center sm:justify-start sm:gap-0 sm:self-start'
        >
          {title}
          {/* Visible below `sm`, spoken everywhere: the link's name is the title and these words in the order a
              reader sees them, which is the name axe asks for and one a page of six shelves can tell apart. */}
          <span data-slot='section-header-link-label' className='shrink-0 text-body text-primary sm:sr-only'>
            {props.linkLabel}
          </span>
          {/* `.chevron-container svg`: 12px, in the tertiary label, `translate .21s ease-out` by a pixel. */}
          <span
            data-slot='section-header-chevron'
            aria-hidden='true'
            className='ms-1.5 hidden text-foreground/48 transition-transform duration-200 ease-out group-hover/link:translate-x-px motion-reduce:transition-none sm:inline'
          >
            <Icon icon={ArrowRight01Icon} size={12} strokeWidth={2.5} />
          </span>
        </Link>
      )}
      {props.lede === undefined ? null : (
        <p data-slot='section-header-lede' className='mt-0.75 text-body text-muted-foreground'>
          {props.lede}
        </p>
      )}
    </div>
  )
}
