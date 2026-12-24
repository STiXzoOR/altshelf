'use client'

import * as React from 'react'
import type { IconSvgElement } from '@hugeicons/react'
import { Button } from '@altshelf/ui/components/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@altshelf/ui/components/dialog'
import { Icon } from '@altshelf/ui/components/icon'
import { Item, ItemContent, ItemMedia } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'

/**
 * What an app may reach, as App Privacy-style cards.
 *
 * Constraint 11 is the whole reason this component exists in this shape: an entitlement is a key like
 * `com.apple.developer.carplay-audio`, and that is exactly the reverse-DNS identifier that must never be put in
 * front of a person. The caller describes the keys — `@altshelf/core/permissions` does it — and passes words; the
 * keys that have no description arrive already collapsed into a single row.
 *
 * The explanation opens in a centred dialog at every size. It is an iOS alert, which is centred on a phone too;
 * `responsive-dialog` would make it a drawer, which is a different thing that means "choose something".
 */
export interface PermissionItem {
  name: string
  /** The developer's own sentence, or the list of keys behind a collapsed row. */
  description: string
  icon?: IconSvgElement
}

export interface PermissionCard {
  title: string
  text: string
  items: readonly PermissionItem[]
  icon?: IconSvgElement
}

interface PermissionsProps {
  cards: readonly PermissionCard[]
  /** The one answer the explanation offers. */
  okLabel: string
  className?: string
}

export function Permissions(props: PermissionsProps) {
  const [opened, setOpened] = React.useState<PermissionItem | undefined>(undefined)

  return (
    <div data-slot='permissions' className={cn('grid gap-4 lg:grid-cols-2 lg:gap-5 xl:grid-cols-3', props.className)}>
      {props.cards.map((card) => (
        <div key={card.title} data-slot='permission-card' className='rounded-2xl bg-card p-4'>
          {card.icon === undefined ? null : (
            <Icon icon={card.icon} size={30} strokeWidth={1.75} className='text-primary' />
          )}
          <h3 className='mt-2 text-lg font-semibold'>{card.title}</h3>
          <p className='mt-1 text-sm text-muted-foreground'>{card.text}</p>
          {card.items.length === 0 ? null : (
            <div data-slot='permission-items' className='mt-3 divide-y divide-border/60'>
              {card.items.map((item) => (
                <Item
                  key={item.name}
                  data-slot='permission-item'
                  size='sm'
                  render={<button type='button' onClick={() => setOpened(item)} />}
                >
                  {item.icon === undefined ? null : (
                    <ItemMedia variant='icon'>
                      <Icon icon={item.icon} size={20} className='text-muted-foreground' />
                    </ItemMedia>
                  )}
                  <ItemContent>{item.name}</ItemContent>
                </Item>
              ))}
            </div>
          )}
        </div>
      ))}

      <Dialog
        open={opened !== undefined}
        onOpenChange={(next) => {
          if (!next) {
            setOpened(undefined)
          }
        }}
      >
        <DialogContent showCloseButton={false} className='max-w-72 gap-0 p-0 text-center'>
          <div className='min-h-0 overflow-y-auto px-4 pt-5 pb-4'>
            <DialogTitle className='text-base font-semibold'>{opened?.name}</DialogTitle>
            {/* `break-all` because a collapsed row's body is a list of keys with no spaces to break at — the one
                place an identifier is shown, and only because the reader asked what the row stood for. */}
            <DialogDescription className='mt-1 text-xs break-all whitespace-pre-line text-muted-foreground'>
              {opened?.description}
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                variant='ghost'
                className='w-full rounded-t-none rounded-b-4xl border-0 border-t border-border py-3'
              />
            }
          >
            {props.okLabel}
          </DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  )
}
