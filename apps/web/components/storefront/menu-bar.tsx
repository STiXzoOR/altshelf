'use client'

import * as React from 'react'
import { Sheet, SheetContent } from '@altshelf/ui/components/sheet'
import { cn } from '@altshelf/ui/lib/utils'
import { Wordmark } from '@/components/storefront/wordmark'
import { Link, usePathname } from '@/i18n/navigation'

/**
 * `apps.apple.com`'s phone chrome (spec §20.5, re-measured live on 2026-09-07): a 44px bar under a 1px shadow, the
 * hamburger — a 44 × 44 button holding two 20 × 2 bars in the key colour — 12px in, the wordmark centred as the way
 * home. The App Store's web bar is opaque on `--bar`; AltShelf's is that ground at 80 % over the iOS material's
 * saturated 20px blur, by the user's choice. From `sm` the sidebar stands beside the page and the bar is not
 * rendered at all.
 *
 * The drawer is the App Store's: the whole navigation sliding in under the bar, full width and to the viewport's
 * foot on the bar's ground, with no scrim, while the hamburger's two bars turn into the X that closes it. It is a
 * dialog all the same: it takes focus, closes on Escape, on a press outside it — which is the bar — and when the
 * address changes, because the row the reader chose has done its job.
 */
interface MenuBarProps {
  /** The hamburger's accessible name. */
  menuLabel: string
  homeHref: string
  name: string
  /** The sidebar, in its drawer variant. Mounted only while the drawer is open. */
  drawer: React.ReactNode
  className?: string | undefined
}

const BREAD = 'h-0.5 w-5 rounded-full bg-primary transition-transform duration-200 motion-reduce:transition-none'

export function MenuBar(props: MenuBarProps) {
  const [open, setOpen] = React.useState(false)
  const pathname = usePathname()

  React.useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <header
      data-slot='menu-bar'
      className={cn('sticky top-0 z-40 h-11 bg-bar/80 shadow-xs backdrop-material-bar sm:hidden', props.className)}
    >
      {/* `.navigation__header`: a three-column grid, 12px from the start and 11 from the end. */}
      <div className='grid h-full grid-cols-[1fr_auto_1fr] items-center ps-3 pe-2.75'>
        <button
          type='button'
          aria-label={props.menuLabel}
          aria-expanded={open}
          aria-haspopup='dialog'
          onClick={() => setOpen(true)}
          data-slot='menu-bar-menu'
          className='flex size-11 flex-col items-center justify-center gap-1.5 justify-self-start rounded-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/30'
        >
          {/* Two bars 6px apart; open, each travels 4px to the centre and turns 45° into the X. */}
          <span
            aria-hidden='true'
            data-slot='menu-bar-bread'
            className={cn(BREAD, open && 'translate-y-1 rotate-45')}
          />
          <span
            aria-hidden='true'
            data-slot='menu-bar-bread'
            className={cn(BREAD, open && '-translate-y-1 -rotate-45')}
          />
        </button>
        <Link href={props.homeHref} aria-label={props.name} className='inline-flex items-baseline justify-self-center'>
          <Wordmark name={props.name} />
        </Link>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side='top'
          showCloseButton={false}
          aria-label={props.menuLabel}
          data-slot='menu-drawer'
          // `nav.is-expanded`: under the 44px bar, to the foot, the screen's width, on the bar's ground; the bar
          // stays where it is and its X closes the dialog.
          className='bottom-0 w-full max-w-none border-0 bg-bar p-0 shadow-none data-[side=top]:top-11'
          overlayProps={{ className: 'bg-transparent supports-backdrop-filter:backdrop-blur-none' }}
        >
          {props.drawer}
        </SheetContent>
      </Sheet>
    </header>
  )
}
