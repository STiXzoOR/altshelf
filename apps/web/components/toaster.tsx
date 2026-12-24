'use client'

import * as React from 'react'
import { loadToast, type ToastEngine, toastEngine } from '@/lib/toaster'

/** Safari has no `requestIdleCallback`. By then a page has hydrated and painted. */
const SETTLED_MS = 1000

/** Runs it once the page has nothing better to do, and returns what takes that back. */
function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const request = window.requestIdleCallback(run)
    return () => window.cancelIdleCallback(request)
  }

  const timer = window.setTimeout(run, SETTLED_MS)
  return () => window.clearTimeout(timer)
}

/**
 * The region the toasts show in, mounted once and near the end of the page.
 *
 * It arrives after the first load and before anybody needs it, because a live region is only sure to be read out when it
 * was there before its words.
 */
interface ToasterProps {
  /** The region's name, for a reader who listens. */
  label: string
  closeLabel: string
}

export function Toaster(props: ToasterProps) {
  const [engine, setEngine] = React.useState<ToastEngine>()

  React.useEffect(() => {
    void toastEngine.then(setEngine)
    // Offline, or in a tab older than the deployment, it fails. The next press asks again, and nothing else needs it.
    return whenIdle(() => void loadToast().catch(() => undefined))
  }, [])

  return engine === undefined ? null : <engine.ToastProvider label={props.label} closeLabel={props.closeLabel} />
}
