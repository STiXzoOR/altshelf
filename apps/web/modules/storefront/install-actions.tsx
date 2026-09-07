'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import type { StoreId } from '@altshelf/constants/catalog'
import { addSourceLink, type Client } from '@altshelf/core/deep-links'
import { Button, buttonVariants } from '@altshelf/ui/components/button'
import { ActionSheet, type SheetAction } from '@/components/storefront/action-sheet'
import type { StoreFilter } from '@/modules/shell/preferences'

/**
 * The control that hands a source to a sideloading client.
 *
 * Every client takes the feed URL as a percent-encoded query parameter on a `source` host, and the universal
 * altstore.io page always offers the PAL scheme even for a Classic-only source — so the per-client links are built
 * here rather than delegated to it (spec §2). `@altshelf/core/deep-links` owns the shapes.
 *
 * Under every store the control opens the sheet of the three clients and the address to copy. Under one store it
 * is that client's own deep link and nothing else (ADR 0043): a sheet offering an install the reader's client
 * cannot perform is a sheet offering a failure, and the App Store's Get is one button.
 */
interface InstallActionsProps {
  feedUrl: string
  label: string
  title: string
  /** The reader's store, which decides whether this is one link or the sheet. */
  store: StoreFilter
  /** `tint` on a hero's tinted ground, where the key colour would vanish; the default elsewhere. */
  /** `tint` on a publisher's hero, `filled` beside a page title, the tinted pill anywhere else. */
  tone?: 'tint' | 'filled' | undefined
  size?: 'sm' | undefined
}

/** Which client's scheme a store installs with. */
const CLIENT_FOR: Record<StoreId, Client> = { pal: 'altstore-pal', classic: 'altstore', sidestore: 'sidestore' }

export function InstallActions(props: InstallActionsProps) {
  const [open, setOpen] = React.useState(false)
  const t = useTranslations('source')
  const variant = props.tone === 'tint' ? 'tint' : props.tone === 'filled' ? 'filled' : 'pill'
  const size = props.size ?? 'pill'

  if (props.store !== 'all') {
    // A plain anchor on purpose: a custom scheme must not go through the app's own router.
    return (
      <a
        data-slot='install-link'
        href={addSourceLink(CLIENT_FOR[props.store], props.feedUrl)}
        className={buttonVariants({ variant, size })}
      >
        {props.label}
      </a>
    )
  }

  const actions: readonly SheetAction[] = [
    { id: 'pal', label: t('openInPal'), href: addSourceLink('altstore-pal', props.feedUrl) },
    { id: 'classic', label: t('openInClassic'), href: addSourceLink('altstore', props.feedUrl) },
    {
      id: 'sidestore',
      label: t('openInSidestore'),
      href: addSourceLink('sidestore', props.feedUrl)
    },
    { id: 'copy', label: t('copyAddress'), copyValue: props.feedUrl }
  ]

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)} aria-haspopup='dialog'>
        {props.label}
      </Button>
      <ActionSheet
        open={open}
        onOpenChange={setOpen}
        title={props.title}
        actions={actions}
        cancelLabel={t('close')}
        copiedLabel={t('copied')}
      />
    </>
  )
}
