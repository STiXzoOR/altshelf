'use client'

import * as React from 'react'
import {
  Drawer as DrawerPrimitive,
  DrawerBackdrop,
  DrawerClose as DrawerClosePrimitive,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription as DrawerDescriptionPrimitive,
  DrawerTitle as DrawerTitlePrimitive,
  DrawerTrigger as DrawerTriggerPrimitive
} from '@ui-sdk/react/drawer'
import { useBody } from '@altshelf/ui/hooks/use-body'
import { OVERLAY_CLASSNAME } from '@altshelf/ui/lib/overlay'
import {
  SHEET_BODY_CLASSNAME,
  SHEET_CLASSNAME,
  SHEET_DESCRIPTION_CLASSNAME,
  SHEET_TITLE_CLASSNAME
} from '@altshelf/ui/lib/sheet'
import { type SlotProps, slotted } from '@altshelf/ui/lib/slot'
import { cn } from '@altshelf/ui/lib/utils'

type DrawerContextProps = {
  hasSnapPoints: boolean
  modal: NonNullable<React.ComponentProps<typeof DrawerPrimitive>['modal']>
  showSwipeHandle: boolean
}

const DrawerContext = React.createContext<DrawerContextProps | null>(null)

function useDrawer() {
  const context = React.useContext(DrawerContext)

  if (!context) {
    throw new Error('useDrawer must be used within a Drawer.')
  }

  return context
}

/** `side` is the edge it comes from, and a pull back toward that edge closes it. */
function Drawer({
  modal = true,
  showSwipeHandle = false,
  snapPoints,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive> & {
  showSwipeHandle?: boolean
}) {
  const body = useBody()
  const hasSnapPoints = snapPoints !== undefined && snapPoints.length > 0
  const contextValue = React.useMemo(
    () => ({ hasSnapPoints, modal, showSwipeHandle }),
    [hasSnapPoints, modal, showSwipeHandle]
  )

  return (
    <DrawerContext.Provider value={contextValue}>
      <DrawerPrimitive
        container={body ?? null}
        modal={modal}
        {...(snapPoints === undefined ? {} : { snapPoints })}
        {...props}
      />
    </DrawerContext.Provider>
  )
}

function DrawerTrigger({
  render,
  'data-slot': slot = 'drawer-trigger',
  ...props
}: React.ComponentProps<typeof DrawerTriggerPrimitive> & SlotProps) {
  return <DrawerTriggerPrimitive render={slotted('button', slot, render)} {...props} />
}

function DrawerClose({
  render,
  'data-slot': slot = 'drawer-close',
  ...props
}: React.ComponentProps<typeof DrawerClosePrimitive> & SlotProps) {
  return <DrawerClosePrimitive render={slotted('button', slot, render)} {...props} />
}

/** UI SDK writes its opacity as the sheet moves, so it has no transition of its own to fight that with. */
function DrawerOverlay({
  className,
  render,
  'data-slot': slot = 'drawer-overlay',
  ...props
}: React.ComponentProps<typeof DrawerBackdrop> & SlotProps) {
  return (
    <DrawerBackdrop
      render={slotted('div', slot, render)}
      className={cn(OVERLAY_CLASSNAME, 'select-none', className)}
      {...props}
    />
  )
}

/** Only the mark: the whole sheet is what a finger moves. */
function DrawerSwipeHandle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='drawer-swipe-handle'
      aria-hidden='true'
      className={cn(
        'relative z-10 flex h-3 w-full shrink-0 cursor-grab items-end justify-center transition-opacity duration-200 group-data-nested-open/drawer-popup:opacity-0 group-data-[side=left]/drawer-popup:order-last group-data-[side=left]/drawer-popup:h-full group-data-[side=left]/drawer-popup:w-3 group-data-[side=left]/drawer-popup:items-center group-data-[side=left]/drawer-popup:justify-start group-data-[side=right]/drawer-popup:h-full group-data-[side=right]/drawer-popup:w-3 group-data-[side=right]/drawer-popup:items-center group-data-[side=right]/drawer-popup:justify-end group-data-[side=top]/drawer-popup:order-last group-data-[side=top]/drawer-popup:items-start after:block after:h-1.5 after:w-[100px] after:shrink-0 after:rounded-full after:bg-muted group-data-[side=left]/drawer-popup:after:h-[100px] group-data-[side=left]/drawer-popup:after:w-1.5 group-data-[side=right]/drawer-popup:after:h-[100px] group-data-[side=right]/drawer-popup:after:w-1.5 active:cursor-grabbing',
        className
      )}
      {...props}
    />
  )
}

function DrawerContent({
  className,
  children,
  overlayProps,
  render,
  'data-slot': slot = 'drawer-popup',
  ...props
}: Omit<React.ComponentProps<typeof DrawerContentPrimitive>, 'children'> &
  SlotProps & {
    children?: React.ReactNode
    /** Passed through to the backdrop, so a nested shell can force its own. See `responsive-dialog`. */
    overlayProps?: React.ComponentProps<typeof DrawerOverlay> | undefined
  }) {
  const { hasSnapPoints, modal, showSwipeHandle } = useDrawer()

  if (!useBody()) {
    return null
  }

  return (
    <>
      {modal === true && <DrawerOverlay {...overlayProps} />}
      <DrawerContentPrimitive
        render={slotted('div', slot, render)}
        data-snap-points={hasSnapPoints ? '' : undefined}
        className={cn(SHEET_CLASSNAME, 'data-snap-points:h-dvh', className)}
        {...props}
      >
        {showSwipeHandle && <DrawerSwipeHandle />}
        <div data-slot='drawer-content' className={SHEET_BODY_CLASSNAME}>
          {children}
        </div>
      </DrawerContentPrimitive>
    </>
  )
}

function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='drawer-header'
      className={cn(
        'flex shrink-0 flex-col gap-0.5 p-4 pb-0 group-data-[side=bottom]/drawer-popup:text-center group-data-[side=top]/drawer-popup:text-center md:gap-1.5 md:text-start',
        className
      )}
      {...props}
    />
  )
}

function DrawerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='drawer-footer'
      className={cn('mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0', className)}
      {...props}
    />
  )
}

function DrawerTitle({
  className,
  render,
  'data-slot': slot = 'drawer-title',
  ...props
}: React.ComponentProps<typeof DrawerTitlePrimitive> & SlotProps) {
  return (
    <DrawerTitlePrimitive
      render={slotted('h2', slot, render)}
      className={cn(SHEET_TITLE_CLASSNAME, className)}
      {...props}
    />
  )
}

function DrawerDescription({
  className,
  render,
  'data-slot': slot = 'drawer-description',
  ...props
}: React.ComponentProps<typeof DrawerDescriptionPrimitive> & SlotProps) {
  return (
    <DrawerDescriptionPrimitive
      render={slotted('p', slot, render)}
      className={cn(SHEET_DESCRIPTION_CLASSNAME, className)}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTitle,
  DrawerTrigger
}
