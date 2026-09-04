import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * A shelf's title row, and the link that opens the whole list.
 *
 * The link's accessible name carries the section title as well as its own words. A page with six shelves otherwise
 * offers a reader six links all called "See all", which is a list that says nothing about where any of them go.
 * Visually only the caller's words show; the title is repeated for readers alone.
 */
interface SectionHeaderProps {
  title: string
  /** Where the fuller list is. Omit when the shelf is everything there is. */
  href?: string
  /** The link's visible words. Required with `href` — §18 keeps them out of the component. */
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

  return (
    <div data-slot='section-header' className={cn('mb-3 flex items-baseline justify-between gap-4', props.className)}>
      <Heading id={props.id} data-slot='section-header-title' className='text-3xl font-bold lg:text-xl'>
        {props.title}
      </Heading>
      {props.href === undefined || props.linkLabel === undefined ? null : (
        <Link
          data-slot='section-header-link'
          href={props.href}
          aria-label={props.linkAccessibleLabel ?? `${props.linkLabel} ${props.title}`}
          className='group/link flex shrink-0 items-center gap-0.5 text-base font-semibold text-primary lg:text-sm'
        >
          {props.linkLabel}
          <Icon
            icon={ArrowRight01Icon}
            size={14}
            strokeWidth={2.5}
            className='hidden transition-transform group-hover/link:translate-x-px lg:inline'
          />
        </Link>
      )}
    </div>
  )
}
