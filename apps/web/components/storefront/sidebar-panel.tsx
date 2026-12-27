'use client'

import * as React from 'react'
import { SidebarLeftIcon } from '@hugeicons/core-free-icons'
import { DialogCloseButton } from '@altshelf/ui/components/dialog'
import { Icon } from '@altshelf/ui/components/icon'
import { Sheet, SheetContent, SheetTrigger } from '@altshelf/ui/components/sheet'
import { cn } from '@altshelf/ui/lib/utils'
import { usePathname } from '@/i18n/navigation'

/**
 * An iPad's sidebar (redesign §7.1): the desktop's, in a floating pane of thick glass, 12px from the screen's edges,
 * that the button in the top bar brings in from the start.
 *
 * It is the dialog's engine and not the drawer's, which would follow a finger and is a second one for every page to
 * carry. So it has a Close, beside Escape and a press on the page behind it.
 *
 * It renders at the end of the page and not inside the bar, so its glass frosts the page. It closes when the reader goes
 * somewhere, which includes the page they are already on: that link navigates nowhere and has still done its job.
 */
interface SidebarPanelProps {
  /** What the panel is, for a reader. */
  label: string
  /** What its button does. */
  toggleLabel: string
  /** The word of its Close. */
  closeLabel: string
  /** Hears whether the panel is in the page, from its opening until it has left. */
  onInUse?: ((isInUse: boolean) => void) | undefined
  /** The sidebar, in its `panel` variant. Mounted only while the panel is open. */
  children: React.ReactNode
}

/**
 * 300px wide, 12 from the screen's edges, and it comes from past them, its shadow included.
 */
const PANEL = cn(
  'rounded-3xl duration-300',
  'data-[side=left]:inset-y-3 data-[side=left]:left-3 data-[side=left]:h-auto data-[side=left]:w-75 data-[side=left]:sm:max-w-none',
  'data-[side=left]:data-starting-style:-translate-x-85 data-[side=left]:data-ending-style:-translate-x-85'
)

export function SidebarPanel(props: SidebarPanelProps) {
  const [open, setOpen] = React.useState(false)
  // To the end of its way out.
  const [isThere, setIsThere] = React.useState(false)
  const pathname = usePathname()
  const onInUse = props.onInUse

  if (open && !isThere) {
    setIsThere(true)
  }

  React.useEffect(() => {
    setOpen(false)
  }, [pathname])

  React.useLayoutEffect(() => {
    if (!isThere) {
      return undefined
    }
    onInUse?.(true)

    return () => onInUse?.(false)
  }, [isThere, onInUse])

  return (
    <Sheet open={open} onOpenChange={setOpen} onOpenChangeComplete={setIsThere}>
      <SheetTrigger
        data-slot='sidebar-panel-toggle'
        aria-label={props.toggleLabel}
        className='flex size-12 items-center justify-center rounded-full text-foreground outline-none material-bar focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset'
      >
        <Icon icon={SidebarLeftIcon} strokeWidth={2} />
      </SheetTrigger>
      <SheetContent
        data-slot='sidebar-panel'
        side='left'
        aria-label={props.label}
        initialFocus='content'
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a') !== null) {
            setOpen(false)
          }
        }}
        // A search answered here has its results under the panel. One the browser sends is left alone: a form that is
        // taken out of the page before it goes is never sent.
        onSubmit={(event) => {
          if (event.defaultPrevented) {
            setOpen(false)
          }
        }}
        className={PANEL}
      >
        {props.children}
        <DialogCloseButton
          label={props.closeLabel}
          className='top-[max(var(--spacing)*4,calc(env(safe-area-inset-top)-var(--spacing)))]'
        />
      </SheetContent>
    </Sheet>
  )
}
