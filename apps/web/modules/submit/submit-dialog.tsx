'use client'

import { Suspense, useState } from 'react'
import { useTranslations } from 'next-intl'
import { parseAsBoolean, useQueryState } from 'nuqs'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle
} from '@altshelf/ui/components/responsive-dialog'
import { SubmitForm } from './form.tsx'
import type { SubmitResult } from './result.ts'
import type { SubmitInput } from './schema.ts'

/**
 * Submitting a source, as a dialog on the directory (spec §20.8, 2026-09-07): a centred dialog from `sm` and a
 * sheet on a phone, holding the form and everything the form becomes.
 *
 * The address is the state: `?submit=true` opens it, so a link opens it and the back button closes it — the entry
 * is pushed for that. A page that was the form is a page a reader lost their place on the directory to reach; a
 * dialog keeps the directory behind it.
 */
interface SubmitDialogProps {
  action: (input: SubmitInput) => Promise<SubmitResult>
}

const OPEN = parseAsBoolean.withDefault(false).withOptions({ history: 'push' })

function Island(props: SubmitDialogProps) {
  const [open, setOpen] = useQueryState('submit', OPEN)
  const t = useTranslations('submit')
  const shared = useTranslations('settings')

  // Open as the page comes, by its address, it is simply there: it has no way up, and UI SDK gives its field the focus.
  const [isRaised, setIsRaised] = useState(!open)

  /**
   * The first field takes the focus once the sheet stands, and not on its way up: the keyboard would come under a moving
   * sheet, and UI SDK then scrolls the form for a field that is still below the screen. Only while the sheet itself has
   * the focus: a reader who has moved it, to a field or to the Close, keeps it there. UI SDK also says that a sheet
   * closed on its way up stands, so what the address says is asked as well.
   */
  function onOpenChangeComplete(isOpen: boolean) {
    const surface = document.activeElement

    if (!isOpen) {
      setIsRaised(true)
    } else if (open && surface?.matches('[role="dialog"]') === true) {
      surface.querySelector('input')?.focus({ preventScroll: true })
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => void setOpen(next ? true : null)}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <ResponsiveDialogContent
        closeLabel={shared('close')}
        {...(isRaised ? { initialFocus: 'content' } : {})}
        className='sm:max-w-xl'
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('lede')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <SubmitForm action={props.action} />
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

export function SubmitDialog(props: SubmitDialogProps) {
  // The address is read on the client, which a static shell has to wait for (§7.2); closed, there is nothing to show.
  return (
    <Suspense fallback={null}>
      <Island action={props.action} />
    </Suspense>
  )
}
