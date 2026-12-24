'use client'

import type * as React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@altshelf/ui/components/dialog'

/**
 * An app's version history over its page, on a desktop: the glass dialog with the list scrolling inside it.
 *
 * A phone and an iPad have the page of the same name instead, which is pushed as any other is.
 */
interface VersionsOverlayProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Whose history it is: the app, and the source it is read from. */
  description: string
  closeLabel: string
  /** What the focus goes back to. */
  opener: () => HTMLElement | null
  children: React.ReactNode
}

export function VersionsOverlay(props: VersionsOverlayProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent
        data-slot='versions-overlay'
        closeLabel={props.closeLabel}
        initialFocus='content'
        finalFocus={props.opener}
        className='sm:max-w-2xl'
      >
        <DialogHeader className='pe-10'>
          <DialogTitle className='text-title-2 font-bold'>{props.title}</DialogTitle>
          <DialogDescription className='text-body'>{props.description}</DialogDescription>
        </DialogHeader>
        <div
          data-slot='versions-overlay-list'
          tabIndex={0}
          role='group'
          aria-label={props.title}
          className='-mx-6 -mb-6 min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:ring-inset'
        >
          {props.children}
        </div>
      </DialogContent>
    </Dialog>
  )
}
