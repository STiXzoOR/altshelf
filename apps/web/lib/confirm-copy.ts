import { loadToast } from '@/lib/toaster'

const COPIED_MS = 2500

/** Says that something is on the clipboard. One toast for all of them, so a second press renews it and adds no other. */
export async function confirmCopy(words: string): Promise<void> {
  try {
    const engine = await loadToast()
    engine.toast(words, { id: 'copied', duration: COPIED_MS })
  } catch {
    // Offline before the toasts had come. The copy itself is made, and there is nothing to say it with.
  }
}
