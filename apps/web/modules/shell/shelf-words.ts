import type { ShelfWords } from '@/components/storefront/shelf'

/** What a shelf's paddles are called. `words` is the `hub` namespace's translator. */
export const shelfWordsOf = (words: (key: string) => string): ShelfWords => ({
  previous: words('scrollBack'),
  next: words('scrollForward')
})
