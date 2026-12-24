'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { reload } from '@/lib/reload'
import { loadToast } from '@/lib/toaster'
import { isBusy } from '@/modules/shell/quiet'
import { whenNotTyping } from '@/modules/shell/typing'

/**
 * A newer version of what the reader has open (redesign §7.4), of which there are two kinds.
 *
 * **The site.** A new service worker waits until a page lets it take over. A page that is of its version already lets it
 * at once, without a word. A page of the version before says "AltShelf has been updated", and is left alone until
 * "Reload" is pressed: it goes on working, because its files stay for as long as its deployment does (ADR 0044). That
 * press reloads every tab that is behind, once the new worker has taken over and not before.
 *
 * **The page.** The worker shows a kept page where the network is slow or gone, and that one can be a month old. It is
 * renewed as soon as the network answers. The page then takes the new one by itself where the reader has touched
 * nothing, because there is nothing to lose, and otherwise says "This page has been updated" with "Show".
 *
 * Either is said once nothing else is open, on no timer. The functions are outside the hooks because the React Compiler
 * has no part in them, and in the first load because a kept page cannot fetch a late file without a network.
 */
interface Notice {
  title: string
  label: string
}

type Ask = (worker: ServiceWorker, message: object) => Promise<unknown>

const ask: Ask = (worker, message) =>
  new Promise((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = (event) => {
      channel.port1.close()
      resolve(event.data)
    }
    worker.postMessage(message, [channel.port2])
  })

const AGAIN_MS = 1000

/** Says it once nothing is in its way, unless that has ended first. Rejects where the toasts do not come. */
async function say(notice: Notice, onAction: () => void, signal: AbortSignal): Promise<void> {
  while (isBusy() || document.visibilityState === 'hidden') {
    await new Promise((resolve) => {
      setTimeout(resolve, AGAIN_MS)
    })
  }
  if (signal.aborted) {
    return
  }
  const toasts = await loadToast()
  if (signal.aborted) {
    return
  }
  const id = toasts.toast(notice.title, { duration: Infinity, action: { label: notice.label, onAction } })
  signal.addEventListener('abort', () => toasts.toast.dismiss(id))
}

/** What the tabs tell each other: the version that has taken over. */
const CHANNEL = 'altshelf-update'

/** An installed app is seldom opened anew, and only that makes a browser look for a new worker. */
const LOOK_EVERY_MS = 60 * 60 * 1000

async function watchSite(revision: string, notice: Notice, signal: AbortSignal): Promise<void> {
  const container = navigator.serviceWorker
  const tabs = new BroadcastChannel(CHANNEL)
  const reloadFor = (theirs: unknown) => (theirs === revision ? undefined : whenNotTyping(reload))
  tabs.onmessage = (event) => reloadFor(event.data)
  signal.addEventListener('abort', () => tabs.close())

  const registration = await container.ready
  if (signal.aborted) {
    return
  }

  async function takeOver(theirs: unknown): Promise<void> {
    const waiting = registration.waiting
    // Another tab can have let it in by now.
    if (waiting !== null) {
      await new Promise((resolve) => {
        container.addEventListener('controllerchange', resolve, { once: true })
        waiting.postMessage({ type: 'SKIP_WAITING' })
      })
    }
    tabs.postMessage(theirs)
    reload()
  }

  async function consider(): Promise<void> {
    const waiting = registration.waiting
    if (waiting === null) {
      return
    }
    const theirs = await ask(waiting, { type: 'REVISION' })
    if (theirs === revision) {
      waiting.postMessage({ type: 'SKIP_WAITING' })
      return
    }
    // Where the toasts do not come it is not said: the next page that is opened is the new version's.
    await say(notice, () => void takeOver(theirs), signal).catch(() => undefined)
  }

  function follow(): void {
    const installing = registration.installing
    installing?.addEventListener('statechange', () => void consider(), { signal })
  }

  registration.addEventListener('updatefound', follow, { signal })
  follow()

  let looked = Date.now()
  const look = () => {
    if (document.visibilityState === 'visible' && Date.now() - looked > LOOK_EVERY_MS) {
      looked = Date.now()
      // Without a network there is nothing to find.
      void registration.update().catch(() => undefined)
    }
  }
  document.addEventListener('visibilitychange', look, { signal })

  await consider()
}

const TOUCHES = ['scroll', 'pointerdown', 'keydown'] as const

async function watchPage(notice: Notice, signal: AbortSignal): Promise<void> {
  const container = navigator.serviceWorker
  const page = window.location.pathname + window.location.search
  let isTouched = window.scrollY > 0
  for (const touch of TOUCHES) {
    window.addEventListener(touch, () => (isTouched = true), { signal, once: true, passive: true })
  }
  if (container.controller === null) {
    return
  }
  const deployment = await ask(container.controller, { type: 'KEPT_FROM', page })
  if (typeof deployment !== 'string') {
    return
  }

  let isSaid = false
  async function renew(): Promise<void> {
    if (!navigator.onLine || container.controller === null || isSaid) {
      return
    }
    const isNewer = await ask(container.controller, { type: 'RENEW', page, deployment })
    if (isNewer !== true || isSaid || signal.aborted) {
      return
    }
    isSaid = true
    if (!isTouched && !isBusy()) {
      reload()
      return
    }
    // Without its toasts the page is behind by more than its words: files of its own are gone.
    await say(notice, reload, signal).catch(() => whenNotTyping(reload))
  }

  window.addEventListener('online', () => void renew(), { signal })
  await renew()
}

interface AppUpdateProps {
  /** The version of the site the page is of (`lib/revision.ts`). */
  revision: string
}

export function AppUpdate(props: AppUpdateProps) {
  const t = useTranslations('pwa')
  const pathname = usePathname()
  // The document's own page. One that the router brought later came from the network.
  const [first] = React.useState(pathname)
  const revision = props.revision
  const updated = t('updated')
  const again = t('reload')
  const pageUpdated = t('pageUpdated')
  const show = t('show')

  React.useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      return undefined
    }
    const watching = new AbortController()
    void watchSite(revision, { title: updated, label: again }, watching.signal)

    return () => watching.abort()
  }, [revision, updated, again])

  React.useEffect(() => {
    if (!('serviceWorker' in navigator) || pathname !== first) {
      return undefined
    }
    const watching = new AbortController()
    void watchPage({ title: pageUpdated, label: show }, watching.signal)

    return () => watching.abort()
  }, [pathname, first, pageUpdated, show])

  return null
}
