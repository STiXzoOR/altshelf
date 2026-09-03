'use client'

import * as React from 'react'
import type { StoreId } from '@altshelf/constants/catalog'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Item, ItemContent } from '@altshelf/ui/components/item'
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle
} from '@altshelf/ui/components/responsive-dialog'
import { useCopy } from '@altshelf/ui/hooks/use-copy'

/**
 * The iOS action sheet: a grouped list of things a reader can do, and Cancel below them.
 *
 * It composes the responsive dialog family directly. There is no shell of our own in between, because a shell
 * would only be the family's own header, body and footer with a border and some padding written over them.
 *
 * An action with a destination is a link and one without is a button, which is the same distinction the Get
 * control draws: installing opens a client through a deep link, and copying happens here. Cancel is the
 * primitive's own `Close`, so there is one idea of whether the sheet is open rather than two.
 *
 * The QR tile is not built here. Encoding a deep link is not a sheet's job, and the registry item that does it is
 * two thousand lines of vendored encoder that every route opening a sheet would carry.
 */
export interface SheetAction {
  id: string
  label: string
  /** Where it goes: a deep link into a client, always an external scheme rather than a route of ours. */
  href?: string
  /** What it copies instead of going anywhere. */
  copyValue?: string
  /** Which clients this action is for. The store switch hides the rest. */
  stores?: readonly StoreId[]
}

interface ActionSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  actions: readonly SheetAction[]
  cancelLabel: string
  /** What a copy action says once it has copied. */
  copiedLabel: string
  /** The page's own tile beside the actions — a QR code, from 640px. */
  aside?: React.ReactNode
}

export function ActionSheet(props: ActionSheetProps) {
  const clipboard = useCopy()
  const [copiedId, setCopiedId] = React.useState<string | undefined>(undefined)

  async function copy(action: SheetAction): Promise<void> {
    if (action.copyValue === undefined) {
      return
    }
    await clipboard.copy(action.copyValue)
    setCopiedId(action.id)
  }

  return (
    <ResponsiveDialog open={props.open} onOpenChange={props.onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{props.title}</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>

        <div className='flex flex-col gap-4 sm:flex-row-reverse sm:items-start'>
          {props.aside === undefined ? null : (
            <div data-slot='action-sheet-aside' className='hidden sm:block'>
              {props.aside}
            </div>
          )}
          {/* Not an `ItemGroup`: that is `role="list"`, and each row here is a link or a button whose own role
              must survive. A menu of actions is not a list of things. */}
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            {props.actions.map((action) => (
              <Item
                key={action.id}
                data-slot='action-sheet-action'
                data-stores={action.stores === undefined ? undefined : action.stores.join(' ')}
                variant='muted'
                size='sm'
                render={
                  action.href === undefined ? (
                    <button type='button' onClick={() => void copy(action)} />
                  ) : (
                    // A plain anchor on purpose: these are `altstore://` deep links into a client, and `next/link`
                    // would try to route a custom scheme through the app's own router.
                    <a href={action.href} />
                  )
                }
              >
                <ItemContent>
                  <span className='text-primary'>{action.label}</span>
                </ItemContent>
                {copiedId === action.id && clipboard.copied ? (
                  <span aria-live='polite' className='text-muted-foreground'>
                    {props.copiedLabel}
                  </span>
                ) : null}
              </Item>
            ))}
          </div>
        </div>

        <ResponsiveDialogFooter>
          <ResponsiveDialogClose className={buttonVariants({ variant: 'secondary' })}>
            {props.cancelLabel}
          </ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
