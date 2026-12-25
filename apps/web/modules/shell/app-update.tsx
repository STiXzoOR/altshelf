'use client'

import * as React from 'react'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { withoutLocale } from '@/i18n/paths'
import { reload } from '@/lib/reload'
import { loadToast } from '@/lib/toaster'
import { isBusy, isOccupied } from '@/modules/shell/quiet'
import { whenNotTyping } from '@/modules/shell/typing'

/**
 * A newer version of what the reader has open (redesign §7.4), of which there are two kinds.
 *
 * **The site.** A new service worker waits until a page lets it take over. A page that is of its version already lets it
 * at once, without a word. A page of the version before says "AltShelf has been updated", once for each version, and is
 * left alone until "Reload" is pressed: it goes on working, because its files stay for as long as its deployment does
 * (ADR 0044). That press reloads every tab that is behind, once the new worker has taken over and not before. The
 * tab that was pressed goes at once, unless it had to wait for the network. Every other waits until nothing is open in
 * it. None reloads without a network, which could leave it with less than it has.
 *
 * **The page.** The worker shows a kept page where the network is slow or gone, and that one can be a month old. It is
 * renewed as soon as the network answers, which can be a while after the browser says that there is one. The page then
 * takes the new one by itself where the reader has touched nothing, because there is nothing to lose, and otherwise says
 * "This page has been updated" with "Reload".
 *
 * Either is said once nothing else is open, on no timer. The functions are outside the hooks because the React Compiler
 * has no part in them, and in the first load because a kept page cannot fetch a late file without a network.
 */
interface Notice {
  title: string
  label: string
}

type Ask = (worker: ServiceWorker, message: object) => Promise<unknown>

/** A browser can stop a worker in the middle of its work, and then nobody answers. */
const SILENT_MS = 30 * 1000

/** What a worker answers, or nothing where it is silent. */
const ask: Ask = (worker, message) =>
  new Promise((resolve) => {
    const channel = new MessageChannel()
    const end = (answer: unknown) => {
      clearTimeout(timer)
      channel.port1.close()
      resolve(answer)
    }
    const timer = setTimeout(() => end(undefined), SILENT_MS)
    channel.port1.onmessage = (event) => end(event.data)
    worker.postMessage(message, [channel.port2])
  })

const AGAIN_MS = 1000
const SOON_MS = 250

interface Saying {
  onAction: () => void
  /** The reader has put it away, by Close, by Escape or with a finger. */
  onClose?: () => void
  signal: AbortSignal
}

/**
 * A reload is on its way, and waits for the reader. Nothing more is said until then: a notice on the screen would be one
 * more thing in its way, and would have nothing left to offer.
 */
let isLeaving = false
let takeNoticeAway: (() => void) | undefined

/** Says it once nothing is in its way, unless that has ended first. Rejects where the toasts do not come. */
async function say(notice: Notice, saying: Saying): Promise<void> {
  const signal = saying.signal
  const isOver = () => signal.aborted || isLeaving
  while (!isOver() && (isBusy() || document.visibilityState === 'hidden')) {
    await new Promise((resolve) => {
      setTimeout(resolve, AGAIN_MS)
    })
  }
  const toasts = isOver() ? undefined : await loadToast()
  if (toasts === undefined || isOver()) {
    return
  }
  const id = toasts.toast(notice.title, {
    duration: Infinity,
    action: { label: notice.label, onAction: saying.onAction },
    onDismiss: (details) => {
      if (details.reason !== 'action' && details.reason !== 'imperative') {
        saying.onClose?.()
      }
    }
  })
  takeNoticeAway = () => toasts.toast.dismiss(id)
  signal.addEventListener('abort', takeNoticeAway)
}

/**
 * Reloads a tab in which nobody asked for it, once the reader is in the middle of nothing: no sheet is open, no field is
 * in use and no form is being filled in.
 */
function reloadWhenFree(isReady: () => boolean = () => true): void {
  isLeaving = true
  takeNoticeAway?.()
  whenNotTyping(() => {
    if (isReady() && !isBusy()) {
      isLeaving = false
      reload()
      return
    }
    setTimeout(() => reloadWhenFree(isReady), SOON_MS)
  })
}

const isOnline = (): boolean => navigator.onLine

/** Settles once there is a network, and says meanwhile what it is waiting for. Answers whether it had to wait. */
async function untilOnline(words: string, signal: AbortSignal): Promise<boolean> {
  const back = new Promise((resolve) => {
    window.addEventListener('online', resolve, { once: true })
  })
  if (isOnline()) {
    return false
  }
  const toasts = await loadToast()
  const id = toasts.toast(words, { duration: Infinity })
  signal.addEventListener('abort', () => toasts.toast.dismiss(id))
  await back
  toasts.toast.dismiss(id)

  return true
}

/** What the tabs tell each other: the version that has taken over. */
const CHANNEL = 'altshelf-update'

/** The version whose notice was closed. For the tab and not the document, which a kept page can bring back. */
const CLOSED = 'altshelf-update-closed'

function closedVersion(): string | null {
  try {
    return sessionStorage.getItem(CLOSED)
  } catch {
    return null
  }
}

function markClosed(version: string): void {
  try {
    sessionStorage.setItem(CLOSED, version)
  } catch {
    // Then the next document says it once more.
  }
}

/** An installed app is seldom opened anew, and only that makes a browser look for a new worker. */
const LOOK_EVERY_MS = 60 * 60 * 1000

/** A worker that was let in takes over at once, or not at all. */
const TAKES_OVER_MS = 4000

/** The page that opens a link shared to the app reads it once: a reload before it has gone on would lose the link. */
const isOpeningShared = (): boolean => withoutLocale(window.location.pathname) === '/share'

interface SiteNotice extends Notice {
  /** In its place, where "Reload" was pressed without a network. */
  later: string
}

async function watchSite(revision: string, notice: SiteNotice, signal: AbortSignal): Promise<void> {
  const container = navigator.serviceWorker
  /** The notice that waits to be said or is on the screen. There is one, and it speaks for every version since. */
  let speaking: AbortController | undefined
  let latest = ''
  let isAsked = false

  function quiet(): void {
    speaking?.abort()
    speaking = undefined
  }

  function reloadFor(theirs: unknown): void {
    if (theirs !== revision && !isAsked) {
      isAsked = true
      quiet()
      reloadWhenFree(() => isOnline() && !isOpeningShared())
    }
  }

  // Closed while the page is put away, because an open one can keep a browser from putting it away whole.
  let tabs: BroadcastChannel | undefined
  function listen(): void {
    tabs ??= new BroadcastChannel(CHANNEL)
    tabs.onmessage = (event) => reloadFor(event.data)
  }
  function hush(): void {
    tabs?.close()
    tabs = undefined
  }
  listen()
  window.addEventListener('pageshow', listen, { signal })
  window.addEventListener('pagehide', hush, { signal })
  signal.addEventListener('abort', () => {
    hush()
    quiet()
  })

  const registration = await container.ready
  if (signal.aborted) {
    return
  }

  async function takeOver(): Promise<void> {
    isAsked = true
    speaking = undefined
    const hasWaited = await untilOnline(notice.later, signal)
    const waiting = registration.waiting
    // Another tab can have let it in by now.
    if (waiting !== null) {
      await new Promise((resolve) => {
        container.addEventListener('controllerchange', resolve, { once: true })
        // One that was replaced meanwhile never does. The page that is opened then lets its own worker in.
        setTimeout(resolve, TAKES_OVER_MS)
        waiting.postMessage({ type: 'SKIP_WAITING' })
      })
    }
    tabs?.postMessage(latest)
    // The network can have gone again meanwhile. A press that had to wait is no longer what the reader is doing.
    if ((await untilOnline(notice.later, signal)) || hasWaited) {
      reloadWhenFree(isOnline)
      return
    }
    reload()
  }

  async function consider(): Promise<void> {
    const waiting = registration.waiting
    if (waiting === null) {
      return
    }
    const answer = await ask(waiting, { type: 'REVISION' })
    if (answer === undefined) {
      return
    }
    const theirs = String(answer)
    if (theirs === revision) {
      quiet()
      waiting.postMessage({ type: 'SKIP_WAITING' })
      return
    }
    latest = theirs
    if (isAsked || speaking !== undefined || signal.aborted || theirs === closedVersion()) {
      return
    }
    speaking = new AbortController()
    const onClose = () => {
      speaking = undefined
      markClosed(latest)
    }
    await say(notice, { onAction: () => void takeOver(), onClose, signal: speaking.signal }).catch(() => {
      // The toasts did not come. It is said with the next version, and the next page that is opened is the new one's.
      speaking = undefined
    })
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

/** A network that is back can take a moment to carry anything, or be one that leads nowhere for an hour. */
const ASK_AGAIN_MS = 1000
const ASK_AGAIN_AT_MOST_MS = 5 * 60 * 1000

/** `focusin` for a screen reader, which moves the focus without a key the page hears. */
const TOUCHES = ['scroll', 'pointerdown', 'keydown', 'focusin'] as const

async function watchPage(notice: Notice, signal: AbortSignal): Promise<void> {
  const container = navigator.serviceWorker
  const page = window.location.pathname + window.location.search
  let isTouched = window.scrollY > 0
  for (const touch of TOUCHES) {
    // Captured, because a shelf's own scrolling does not reach the window by itself.
    window.addEventListener(touch, () => (isTouched = true), { signal, once: true, passive: true, capture: true })
  }
  if (container.controller === null) {
    return
  }
  const deployment = await ask(container.controller, { type: 'KEPT_FROM' })
  if (typeof deployment !== 'string') {
    return
  }

  let isSaid = false
  let isAsking = false
  /** Neither yes nor no so far. */
  let isOpen = true
  let wait = ASK_AGAIN_MS
  let timer: ReturnType<typeof setTimeout> | undefined
  signal.addEventListener('abort', () => clearTimeout(timer))

  async function renew(): Promise<void> {
    clearTimeout(timer)
    if (!navigator.onLine || container.controller === null || isSaid || isAsking) {
      return
    }
    isAsking = true
    const answer = await ask(container.controller, { type: 'RENEW', page, deployment })
    isAsking = false
    if (signal.aborted) {
      return
    }
    isOpen = typeof answer !== 'boolean'
    if (isOpen && document.visibilityState === 'visible') {
      timer = setTimeout(() => void renew(), wait)
      wait = Math.min(wait * 2, ASK_AGAIN_AT_MOST_MS)
    }
    if (answer !== true) {
      return
    }
    isSaid = true
    // A toast on a page that nobody has touched is the site's own notice, and what it offers comes with this.
    if (!isTouched && !isOccupied()) {
      reload()
      return
    }
    // Without its toasts the page is behind by more than its words: files of its own are gone.
    await say(notice, { onAction: reload, signal }).catch(() => reloadWhenFree())
  }

  function begin(): void {
    wait = ASK_AGAIN_MS
    void renew()
  }
  /** A page that was put away hears nothing meanwhile, and one that nobody sees asks nothing. */
  function lookAgain(): void {
    clearTimeout(timer)
    if (isOpen && document.visibilityState === 'visible') {
      begin()
    }
  }
  function hearOfNetwork(): void {
    isOpen = true
    lookAgain()
  }
  window.addEventListener('online', hearOfNetwork, { signal })
  window.addEventListener('pageshow', lookAgain, { signal })
  document.addEventListener('visibilitychange', lookAgain, { signal })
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
  const later = t('reloadLater')
  const pageUpdated = t('pageUpdated')

  React.useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      return undefined
    }
    const watching = new AbortController()
    void watchSite(revision, { title: updated, label: again, later }, watching.signal)

    return () => watching.abort()
  }, [revision, updated, again, later])

  React.useEffect(() => {
    if (!('serviceWorker' in navigator) || pathname !== first) {
      return undefined
    }
    const watching = new AbortController()
    void watchPage({ title: pageUpdated, label: again }, watching.signal)

    return () => watching.abort()
  }, [pathname, first, pageUpdated, again])

  return null
}
