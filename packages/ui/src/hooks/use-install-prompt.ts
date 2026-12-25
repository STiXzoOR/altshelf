'use client'

import * as React from 'react'

/** Chromium's own event, which no type library has: it says that the site can be installed, and shows the prompt. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallPromptEvent
  }
}

type InstallState = 'unknown' | 'offered' | 'installed'

let offered: InstallPromptEvent | undefined
let state: InstallState = 'unknown'
let isListening = false
const listeners = new Set<() => void>()

function become(next: InstallState, event?: InstallPromptEvent): void {
  state = next
  offered = event
  for (const listener of listeners) {
    listener()
  }
}

/**
 * Keeps what the browser offers. It says it once, soon after the page has loaded and before anything asks, so this is
 * called with the first page and not by what shows the offer.
 */
export function listenForInstallPrompt(): void {
  if (typeof window === 'undefined' || isListening) {
    return
  }
  isListening = true
  window.addEventListener('beforeinstallprompt', (event) => {
    // Chrome on Android would show a banner of its own.
    event.preventDefault()
    become('offered', event)
  })
  window.addEventListener('appinstalled', () => become('installed'))
}

/** Outside the hook: the React Compiler may move a read of a module's variable past the write that empties it. */
async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const event = offered
  if (event === undefined) {
    return 'unavailable'
  }
  // The browser takes each one once.
  become('unknown')
  await event.prompt()

  return (await event.userChoice).outcome
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const read = (): InstallState => state
const onServer = (): InstallState => 'unknown'

/** Whether the browser can install the site by itself, and what asks it to. Safari and Firefox never can. */
export function useInstallPrompt() {
  const current = React.useSyncExternalStore(subscribe, read, onServer)

  return { canInstall: current === 'offered', isInstalled: current === 'installed', promptInstall }
}
