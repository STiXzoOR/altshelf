import { loadToast } from '@/lib/toaster'

const FAILED_MS = 4000

/** Says that what was pressed could not be loaded. */
export async function sayFailed(words: string): Promise<void> {
  try {
    const toasts = await loadToast()
    toasts.toast(words, { id: 'failed', duration: FAILED_MS })
  } catch {
    // The toasts did not come either. What was pressed is as it was, to be pressed again.
  }
}
