'use client'

import * as React from 'react'
import { SidebarLeftIcon } from '@hugeicons/core-free-icons'
import { Drawer, DrawerContent, DrawerTrigger } from '@altshelf/ui/components/drawer'
import { Icon } from '@altshelf/ui/components/icon'
import { usePathname } from '@/i18n/navigation'

/**
 * An iPad's sidebar (redesign §7.1): the desktop's, in a floating pane of thick glass, 12px from the screen's edges,
 * that the button in the top bar brings in from the start and a finger can push back.
 *
 * It renders at the end of the page and not inside the bar, so its glass frosts the page. It closes when the reader goes
 * somewhere, which includes the page they are already on: that link navigates nowhere and has still done its job.
 */
interface SidebarPanelProps {
  /** What the panel is, for a reader. */
  label: string
  /** What its button does. */
  toggleLabel: string
  /** The sidebar, in its `panel` variant. Mounted only while the panel is open. */
  children: React.ReactNode
}

export function SidebarPanel(props: SidebarPanelProps) {
  const [open, setOpen] = React.useState(false)
  const pathname = usePathname()

  React.useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <Drawer side='left' open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        data-slot='sidebar-panel-toggle'
        aria-label={props.toggleLabel}
        className='flex size-12 items-center justify-center rounded-full text-foreground outline-none material-bar focus-visible:ring-3 focus-visible:ring-ring/30'
      >
        <Icon icon={SidebarLeftIcon} strokeWidth={2} />
      </DrawerTrigger>
      <DrawerContent
        data-slot='sidebar-panel'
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
        // The sheet's dark border would beat the glass's own edge, and the full line it draws for more contrast.
        className='m-3 rounded-3xl material-glass-thick data-[side=left]:w-75 data-[side=left]:sm:w-75 dark:border-(--material-edge) dark:contrast-more:border-current'
      >
        {props.children}
      </DrawerContent>
    </Drawer>
  )
}
