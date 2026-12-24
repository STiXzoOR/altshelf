import { loadToast, type ToastEngine } from '@/lib/toaster'
import { whenHidden } from '@/lib/when-hidden'

export interface OpeningWords {
  /** "Opening SideStore…". */
  title: string
  /** "Didn't open?": in the description, because the action's own words are not read out. */
  question: string
  /** "Get SideStore", and where to. */
  help: string
  home: string
}

/** One toast for all of them: a second press says it of the new store. */
const ID = 'opening'

/**
 * Says that a store is opening, and how to get it if it did not.
 *
 * A page is never told that a link found no app, so the toast has no timer. It goes when the page is hidden, which is the
 * store having opened, or when the reader sends it away. The page is watched from the press and not from the toast: the
 * store can be in front before the toasts have loaded, and a toast made then would wait for the reader to come back.
 */
export async function sayOpening(words: OpeningWords): Promise<void> {
  let hasLeft = false
  let engine: ToastEngine | undefined
  const stopWatching = whenHidden(() => {
    hasLeft = true
    engine?.toast.dismiss(ID)
  })

  try {
    engine = await loadToast()
    if (hasLeft) {
      return
    }
    engine.toast(words.title, {
      id: ID,
      description: words.question,
      duration: Infinity,
      action: { label: words.help, href: words.home, dismiss: false }
    })
  } catch {
    // Offline before the toasts had come. The store opens all the same.
    stopWatching()
  }
}
