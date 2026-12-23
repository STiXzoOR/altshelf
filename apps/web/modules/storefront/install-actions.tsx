'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import type { StoreId } from '@altshelf/constants/catalog'
import { canAddSource, clientFor, getModeFor, STORE_IDS } from '@altshelf/constants/stores'
import { addSourceLink, installLink } from '@altshelf/core/deep-links'
import { Button, buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { ActionSheet, type SheetAction } from '@/components/storefront/action-sheet'
import type { StoreFilter } from '@/modules/shell/preferences'

/**
 * The control that hands a source, or the app itself, to a sideloading client.
 *
 * The universal altstore.io page always offers the PAL scheme even for a Classic-only source, so the per-client links
 * are built here rather than delegated to it (spec §2). `@altshelf/core/deep-links` owns the shapes, and the store
 * decides which of the two it is handed (ADR 0046).
 *
 * Under every store the control opens the sheet of the clients that can take it and the address to copy. Under one
 * store it is that client's own deep link and nothing else (ADR 0043): a sheet offering an install the reader's
 * client cannot perform is a sheet offering a failure, and the App Store's Get is one button. Where that client has
 * nothing it can take, nothing is rendered.
 */
interface InstallActionsProps {
  feedUrl: string
  /** The app's archive, for the clients that take the app itself. */
  downloadUrl?: string | undefined
  /**
   * Whether the source holds a PAL app. Given only where the source itself is what is being added, so its presence
   * is what makes this an Add rather than a Get.
   */
  hasPalApp?: boolean | undefined
  label: string
  title: string
  /** The reader's store, which decides whether this is one link or the sheet. */
  store: StoreFilter
  /** `tint` for clear glass on a header, `filled` beside a page title, the tinted pill anywhere else. */
  tone?: 'tint' | 'filled' | undefined
  size?: 'sm' | undefined
}

/** Each client's row in the sheet, in the `source` namespace's words. */
const OPEN_KEYS = {
  pal: 'openInPal',
  classic: 'openInClassic',
  sidestore: 'openInSidestore',
  feather: 'openInFeather',
  livecontainer: 'openInLivecontainer'
} as const satisfies Record<StoreId, string>

/** Whether a store takes this address: a feed can publish anything, and Feather takes only https. */
function canInstallFrom(store: StoreId, url: string): boolean {
  let protocol: string
  try {
    protocol = new URL(url).protocol
  } catch {
    return false
  }
  return protocol === 'https:' || (protocol === 'http:' && store !== 'feather')
}

/** The link Get follows into a store, or nothing when the store cannot take what there is to hand over. */
function linkFor(store: StoreId, props: InstallActionsProps): string | undefined {
  if (props.hasPalApp !== undefined) {
    return canAddSource(store, { hasPalApp: props.hasPalApp })
      ? addSourceLink(clientFor(store), props.feedUrl)
      : undefined
  }
  if (getModeFor(store) === 'source') {
    return addSourceLink(clientFor(store), props.feedUrl)
  }
  return props.downloadUrl !== undefined && canInstallFrom(store, props.downloadUrl)
    ? installLink(clientFor(store), props.downloadUrl)
    : undefined
}

export function InstallActions(props: InstallActionsProps) {
  const [open, setOpen] = React.useState(false)
  const t = useTranslations('source')
  const variant = props.tone === 'tint' ? 'glass' : props.tone === 'filled' ? 'filled' : 'pill'
  const size = props.size ?? 'pill'
  // A header's Get is the page's one action, and is drawn larger than a row's.
  const className = props.tone === 'tint' ? 'h-9 min-w-22 text-title-3 desktop:h-9' : undefined

  if (props.store !== 'all') {
    const href = linkFor(props.store, props)
    if (href === undefined) {
      return null
    }
    // A plain anchor on purpose: a custom scheme must not go through the app's own router.
    return (
      <a data-slot='install-link' href={href} className={cn(buttonVariants({ variant, size }), className)}>
        {props.label}
      </a>
    )
  }

  const actions: readonly SheetAction[] = [
    ...STORE_IDS.flatMap((store) => {
      const href = linkFor(store, props)
      return href === undefined ? [] : [{ id: store, label: t(OPEN_KEYS[store]), href }]
    }),
    { id: 'copy', label: t('copyAddress'), copyValue: props.feedUrl }
  ]

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={cn(className)}
        onClick={() => setOpen(true)}
        aria-haspopup='dialog'
      >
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
