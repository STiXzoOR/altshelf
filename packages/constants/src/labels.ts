import type { Flag } from '@altshelf/constants/catalog'
import type { Kind } from '@altshelf/core/kinds'

/**
 * What a reader is told about one copy of an app, in the order it is shown. `CONTEXT.md` — Label.
 *
 * Their words are translatable and arrive as props, per `docs/patterns/localisation.md`.
 */
export const LABELS = ['mature', 'tweaked', 'jailbreak', 'beta', 'pal-only', 'patreon'] as const

export type Label = (typeof LABELS)[number]

/** The labels a reader may want to refuse a copy for. The other three are facts, and are not said in amber. */
export const WARNING_LABELS: readonly Label[] = ['mature', 'tweaked', 'jailbreak']

/** What is known about one copy: its source's two facts, then the listing's own three. */
export interface LabelFacts {
  /** What a reviewer said about the source. */
  flags: readonly Flag[]
  /** What the feed says about itself. Caution may follow a publisher's own word, so it is enough for `mature`. */
  feedNsfw: boolean
  beta: boolean
  kinds: readonly Kind[]
  /** Whether a pledge unlocks the app. */
  patreon: boolean
}

export function labelsOf(facts: LabelFacts): Label[] {
  const applies: Record<Label, boolean> = {
    mature: facts.feedNsfw || facts.flags.includes('nsfw'),
    tweaked: facts.flags.includes('tweaked'),
    jailbreak: facts.flags.includes('jailbreak'),
    beta: facts.beta,
    'pal-only': facts.kinds.length > 0 && facts.kinds.every((kind) => kind === 'pal'),
    patreon: facts.patreon
  }
  return LABELS.filter((label) => applies[label])
}
