'use client'

import * as React from 'react'
import { Sheet, SheetContent } from '@altshelf/ui/components/sheet'
import { cn } from '@altshelf/ui/lib/utils'
import { Wordmark } from '@/components/storefront/wordmark'
import { Link, usePathname } from '@/i18n/navigation'

/**
 * `apps.apple.com`'s phone chrome (spec §20.5): a 44px bar on the card ground under a 1px shadow, the hamburger —
 * a 44 × 44 button holding two 20 × 2 bars in the key colour — 12px in, the wordmark centred as the way home, and
 * the sidebar opening as a drawer from the inline start. From `sm` the sidebar stands beside the page and the bar
 * is not rendered at all.
 *
 * The drawer is a dialog: it takes focus, closes on Escape and on the scrim, and closes itself when the address
 * changes, because the row the reader chose has done its job.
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

const BREAD = 'h-0.5 w-5 rounded-full bg-primary'

export function MenuBar(props: MenuBarProps) {
  const [open, setOpen] = React.useState(false)
  const pathname = usePathname()

  React.useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <header data-slot='menu-bar' className={cn('sticky top-0 z-40 h-11 bg-card shadow-xs sm:hidden', props.className)}>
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
          <span aria-hidden='true' data-slot='menu-bar-bread' className={BREAD} />
          <span aria-hidden='true' data-slot='menu-bar-bread' className={BREAD} />
        </button>
        <Link href={props.homeHref} aria-label={props.name} className='inline-flex items-baseline justify-self-center'>
          <Wordmark name={props.name} />
        </Link>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side='left'
          showCloseButton={false}
          aria-label={props.menuLabel}
          data-slot='menu-drawer'
          className='w-65 max-w-[85vw] bg-background p-0'
        >
          {props.drawer}
        </SheetContent>
      </Sheet>
    </header>
  )
}
