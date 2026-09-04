import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * A section's title row, and the link that opens the whole list (§19.6).
 *
 * The App Store draws it two ways and this is both, in one element: on a phone iOS shows the title with "See all"
 * at the right; from `lg` `apps.apple.com` makes the title itself the link and follows it with a chevron. So the
 * one link wraps the title, carries the See all words below `lg` and the chevron from it, and nothing decides in
 * JavaScript — the server output is right at every width and a reader meets one link either way.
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
  /** The link's visible words below `lg`. Required with `href` — §18 keeps them out of the component. */
  linkLabel?: string
  /**
   * What a reader hears instead. Defaults to the visible words followed by the title, because a page with six
   * shelves otherwise offers six links all called "See all" and a reader's link list says nothing.
   *
   * A prop rather than only a default because the two do not compose in every language.
   */
  linkAccessibleLabel?: string
  /** The heading level this section sits at in the page's outline. */
  level?: 1 | 2 | 3 | 4
  id?: string
  className?: string
}

export function SectionHeader(props: SectionHeaderProps) {
  const Heading = `h${props.level ?? 2}` as const

  const title = (
    <Heading
      id={props.id}
      data-slot='section-header-title'
      className='text-2xl font-bold text-balance lg:text-lg lg:leading-6'
    >
      {props.title}
    </Heading>
  )

  return (
    <div data-slot='section-header' className={cn('mb-3 flex flex-col gap-0.5 lg:mb-4', props.className)}>
      {props.href === undefined || props.linkLabel === undefined ? (
        title
      ) : (
        <Link
          data-slot='section-header-link'
          href={props.href}
          aria-label={props.linkAccessibleLabel ?? `${props.linkLabel} ${props.title}`}
          className='group/link flex items-baseline justify-between gap-4 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/30 lg:inline-flex lg:items-center lg:justify-start lg:gap-1 lg:self-start'
        >
          {title}
          <span
            data-slot='section-header-link-label'
            className='shrink-0 text-base font-semibold text-primary lg:hidden'
          >
            {props.linkLabel}
          </span>
          <span
            data-slot='section-header-chevron'
            aria-hidden='true'
            className='hidden text-muted-foreground transition-transform duration-200 ease-out group-hover/link:translate-x-px motion-reduce:transition-none lg:inline'
          >
            <Icon icon={ArrowRight01Icon} size={16} strokeWidth={2.5} />
          </span>
        </Link>
      )}
      {props.lede === undefined ? null : (
        <p data-slot='section-header-lede' className='text-base text-muted-foreground lg:text-sm'>
          {props.lede}
        </p>
      )}
    </div>
  )
}
