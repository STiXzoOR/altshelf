import { toast } from '@altshelf/ui/components/toast'

const COPIED_MS = 2500

/** Says that something is on the clipboard. One toast for all of them, so a second press renews it and adds no other. */
export function confirmCopy(words: string): void {
  toast(words, { id: 'copied', duration: COPIED_MS })
}
