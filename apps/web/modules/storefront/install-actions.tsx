'use client'

import * as React from 'react'
import { addSourceLink } from '@altshelf/core/deep-links'
import { Button } from '@altshelf/ui/components/button'
import { ActionSheet, type SheetAction } from '@/components/storefront/action-sheet'
import { STOREFRONT } from '@/modules/storefront/copy'

/**
 * The control that hands a source to a sideloading client.
 *
 * Every client takes the feed URL as a percent-encoded query parameter on a `source` host, and the universal
 * altstore.io page always offers the PAL scheme even for a Classic-only source — so the per-client links are built
 * here rather than delegated to it (spec §2). `@altshelf/core/deep-links` owns the shapes.
 *
 * The actions carry `stores`, so the store switch hides the ones the reader's client cannot use rather than
 * offering an install that fails inside the client.
 */
interface InstallActionsProps {
  feedUrl: string
  label: string
  title: string
}

export function InstallActions(props: InstallActionsProps) {
  const [open, setOpen] = React.useState(false)

  const actions: readonly SheetAction[] = [
    { id: 'pal', label: 'Open in AltStore PAL', href: addSourceLink('altstore-pal', props.feedUrl), stores: ['pal'] },
    { id: 'classic', label: 'Open in AltStore', href: addSourceLink('altstore', props.feedUrl), stores: ['classic'] },
    {
      id: 'sidestore',
      label: 'Open in SideStore',
      href: addSourceLink('sidestore', props.feedUrl),
      stores: ['sidestore']
    },
    { id: 'copy', label: STOREFRONT.copyAddress, copyValue: props.feedUrl }
  ]

  return (
    <>
      <Button onClick={() => setOpen(true)} aria-haspopup='dialog'>
        {props.label}
      </Button>
      <ActionSheet
        open={open}
        onOpenChange={setOpen}
        title={props.title}
        actions={actions}
        cancelLabel={STOREFRONT.close}
        copiedLabel={STOREFRONT.copied}
      />
    </>
  )
}
