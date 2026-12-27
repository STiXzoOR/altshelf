'use client'

import { Suspense, useEffect, useState } from 'react'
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
import { sayFailed } from '@/lib/say-failed'
import { whenIdle } from '@/lib/when-idle'
import { loadForm } from './load-form.ts'
import type { SubmitResult } from './result.ts'
import type { SubmitInput } from './schema.ts'

/**
 * Submitting a source, as a dialog on the directory (spec §20.8, 2026-09-07): a centred dialog from `sm` and a
 * sheet on a phone, holding the form and everything the form becomes.
 *
 * The address is the state: `?submit=true` opens it, so a link opens it and the back button closes it — the entry
 * is pushed for that. A page that was the form is a page a reader lost their place on the directory to reach; a
 * dialog keeps the directory behind it.
 *
 * The form comes once the directory is idle, so a tap opens it whole. Before that the dialog waits for it: an empty one
 * would grow under the reader's finger.
 */
interface SubmitDialogProps {
  action: (input: SubmitInput) => Promise<SubmitResult>
}

const OPEN = parseAsBoolean.withDefault(false).withOptions({ history: 'push' })

function Island(props: SubmitDialogProps) {
  const [open, setOpen] = useQueryState('submit', OPEN)
  const t = useTranslations('submit')
  const shared = useTranslations('settings')

  const failed = useTranslations('get')('failed')
  const [form, setForm] = useState<{ Form: Awaited<ReturnType<typeof loadForm>> }>()
  const isHere = form !== undefined

  useEffect(() => {
    if (isHere) {
      return undefined
    }
    let isWanted = true
    const bring = async (): Promise<void> => {
      try {
        const Form = await loadForm()
        if (isWanted) {
          setForm({ Form })
        }
      } catch {
        // Offline, or in a tab older than the deployment. Nobody has asked for it yet, or they are told.
        if (isWanted && open) {
          void setOpen(null, { history: 'replace' })
          await sayFailed(failed)
        }
      }
    }
    const stop = open ? void bring() : whenIdle(() => void bring())

    return () => {
      isWanted = false
      stop?.()
    }
  }, [isHere, open, setOpen, failed])

  /**
   * The first field takes the focus once the sheet stands, and not on its way up: the keyboard would come under a moving
   * sheet, and UI SDK then scrolls the form for a field that is still below the screen. Only while the sheet itself has
   * the focus: a reader who has moved it, to a field or to the Close, keeps it there. UI SDK also says that a sheet
   * closed on its way up stands, so what the address says is asked as well.
   */
  function onOpenChangeComplete(isOpen: boolean) {
    const surface = document.activeElement

    if (isOpen && open && surface?.matches('[role="dialog"]') === true) {
      surface.querySelector('input')?.focus({ preventScroll: true })
    }
  }

  return (
    <ResponsiveDialog
      open={open && isHere}
      onOpenChange={(next) => void setOpen(next ? true : null)}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <ResponsiveDialogContent closeLabel={shared('close')} initialFocus='content' className='sm:max-w-xl'>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('lede')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>{form === undefined ? null : <form.Form action={props.action} />}</ResponsiveDialogBody>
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
