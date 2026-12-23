import type { Label } from '@altshelf/constants/labels'

/** Each label in the reader's words. `words` is the `labels` namespace's translator. */
export const labelWordsOf = (words: (key: string) => string): Readonly<Record<Label, string>> => ({
  mature: words('mature'),
  tweaked: words('tweaked'),
  jailbreak: words('jailbreak'),
  beta: words('beta'),
  'pal-only': words('palOnly'),
  patreon: words('patreon')
})
