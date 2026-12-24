import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { buttonVariants } from '@altshelf/ui/components/button'
import { ButtonGroup } from '@altshelf/ui/components/button-group'
import { Icon } from '@altshelf/ui/components/icon'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'

/**
 * Previous, next and the count, for the directory (§19.6).
 *
 * Links rather than buttons, so a crawler follows them and a reader can open a page in a new tab or copy it; the
 * page is the URL's, as every filter on the site is (§7.4). At either end the control that has nowhere to go is
 * a `span` with `aria-disabled` rather than a link with no `href`, so a reader is told it is a control and that
 * it is off. One page needs no pagination at all, and renders none.
 */
interface PaginationProps {
  /** What the landmark is called, for a reader choosing between navigations. */
  label: string
  /** One-based, because it comes from a URL a visitor can read. */
  page: number
  /** How many pages there are. */
  total: number
  hrefFor: (page: number) => string
  previousLabel: string
  nextLabel: string
  /** "Page 2 of 12", already worded. */
  countLabel: string
  className?: string | undefined
}

interface StepProps {
  href: string | undefined
  label: string
  icon: typeof ArrowLeft01Icon
  side: 'previous' | 'next'
}

function Step(props: StepProps) {
  const className = cn(
    buttonVariants({ variant: 'outline', size: 'sm' }),
    // Its height for a finger, which is not the one it is drawn at.
    'relative after:absolute after:inset-x-0 after:-inset-y-1.5',
    props.href === undefined && 'opacity-50'
  )
  const content = (
    <>
      {props.side === 'previous' ? <Icon icon={props.icon} size={16} strokeWidth={2} /> : null}
      <span>{props.label}</span>
      {props.side === 'next' ? <Icon icon={props.icon} size={16} strokeWidth={2} /> : null}
    </>
  )

  if (props.href === undefined) {
    return (
      <span data-slot='pagination-step' data-side={props.side} aria-disabled='true' className={className}>
        {content}
      </span>
    )
  }

  return (
    <IntentLink
      data-slot='pagination-step'
      data-side={props.side}
      href={props.href}
      transitionTypes={props.side === 'previous' ? ['back'] : ['push']}
      className={className}
    >
      {content}
    </IntentLink>
  )
}

export function Pagination(props: PaginationProps) {
  if (props.total <= 1) {
    return null
  }

  return (
    <nav
      data-slot='pagination'
      aria-label={props.label}
      className={cn('flex flex-wrap items-center justify-between gap-4', props.className)}
    >
      <p data-slot='pagination-count' className='text-sm text-muted-foreground tabular-nums'>
        {props.countLabel}
      </p>
      <ButtonGroup>
        <Step
          side='previous'
          icon={ArrowLeft01Icon}
          label={props.previousLabel}
          href={props.page > 1 ? props.hrefFor(props.page - 1) : undefined}
        />
        <Step
          side='next'
          icon={ArrowRight01Icon}
          label={props.nextLabel}
          href={props.page < props.total ? props.hrefFor(props.page + 1) : undefined}
        />
      </ButtonGroup>
    </nav>
  )
}
