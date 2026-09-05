import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { Icon } from '@altshelf/ui/components/icon'
import { cn, cva } from '@altshelf/ui/lib/utils'
import { Link } from '@/i18n/navigation'

/**
 * The phone nav bar, which is transparent over a page's large title and takes that title's place once it has
 * scrolled away. From `sm` the sidebar does this job and the bar is not rendered at all.
 *
 * It takes `collapsed` rather than measuring anything itself. The measurement belongs to the page, which is the
 * only thing that knows where its large title ends: it calls `useScrollCollapse` and puts the returned ref on a
 * sentinel there. Keeping the observation out of here is what lets the bar be rendered at either state in a
 * story, in a test, and on a page that has no large title to begin with.
 *
 * The title is `aria-hidden` until the bar has collapsed. Before that the page's own heading is on screen saying
 * the same words, and a reader should hear them once.
 */
const materialVariants = cva(
  'absolute inset-0 border-b border-border/60 bg-background/80 transition-opacity duration-200 supports-backdrop-filter:backdrop-blur-xl [@media(prefers-reduced-transparency:reduce)]:bg-background',
  { variants: { collapsed: { true: 'opacity-100', false: 'opacity-0' } } }
)

const titleVariants = cva(
  'flex min-w-0 flex-1 items-center justify-center gap-1.5 text-headline font-semibold transition-opacity duration-200',
  { variants: { collapsed: { true: 'opacity-100', false: 'opacity-0' } } }
)

const backVariants = cva('grid size-11 place-items-center rounded-full active:opacity-60', {
  variants: {
    /** Over a tinted header the chevron stays light until the bar's own ground arrives under it. */
    tone: { key: 'text-primary', onTint: 'text-white' }
  },
  defaultVariants: { tone: 'key' }
})

interface NavBarProps {
  title: string
  /** The app icon beside the title, when the page is about one app. */
  icon?: IconSvgElement
  /** Where back goes. Omit at the top of a section, where there is no back. */
  backHref?: string
  /** What back is called. Required with `backHref` — §18. */
  backLabel?: string
  /** The page has a tinted header, so the chevron stays light until the bar's own ground arrives. */
  tinted?: boolean
  /** Whether the page's large title has scrolled under the bar. */
  collapsed: boolean
  /** Controls that belong to the page — a share button, a filter. */
  trailing?: React.ReactNode
  className?: string
}

export function NavBar(props: NavBarProps) {
  return (
    <header
      data-slot='nav-bar'
      data-collapsed={props.collapsed ? 'true' : undefined}
      data-tinted={props.tinted === true ? 'true' : undefined}
      className={cn('fixed inset-x-0 top-0 z-40 sm:hidden', props.className)}
    >
      {/* The material is a sibling rather than the bar's own background so it can fade on its own. Under
          reduced transparency it becomes opaque, which §7.11 makes binding rather than optional. */}
      <div
        aria-hidden='true'
        data-slot='nav-bar-material'
        className={materialVariants({ collapsed: props.collapsed })}
      />
      <nav aria-label={props.title} className='relative mx-auto flex h-11 items-center gap-2 px-1'>
        <div className='flex min-w-11 items-center'>
          {props.backHref === undefined || props.backLabel === undefined ? null : (
            <Link
              data-slot='nav-bar-back'
              href={props.backHref}
              aria-label={props.backLabel}
              className={backVariants({ tone: props.tinted === true && !props.collapsed ? 'onTint' : 'key' })}
            >
              <Icon icon={ArrowLeft01Icon} size={24} strokeWidth={2.25} />
            </Link>
          )}
        </div>
        <div
          data-slot='nav-bar-title'
          aria-hidden={props.collapsed ? undefined : 'true'}
          className={titleVariants({ collapsed: props.collapsed })}
        >
          {props.icon === undefined ? null : <Icon icon={props.icon} size={22} />}
          <p className='truncate'>{props.title}</p>
        </div>
        <div className='flex min-w-11 items-center justify-end gap-1 pe-1'>{props.trailing}</div>
      </nav>
    </header>
  )
}
