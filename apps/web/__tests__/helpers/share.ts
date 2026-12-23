import type { ShareRepository } from '@/data/share'

/** What a share card may show when a test has not said otherwise: everything. */
const EVERYTHING: ShareRepository = {
  shownSources: (slugs) => Promise.resolve(new Set(slugs)),
  shownApps: (bundleIds) => Promise.resolve(new Set(bundleIds))
}

let current: ShareRepository = EVERYTHING

/** Stands in for `share()`. A test file's `vi.mock` factory hands this over. */
export const currentShare = (): ShareRepository => current

/** Keeps the artwork of these apps and sources off a card, as the catalogue does for mature ones. Reset by `resetShare`. */
export function withhold(...keys: string[]): void {
  const shown = (asked: readonly string[]) => Promise.resolve(new Set(asked.filter((key) => !keys.includes(key))))
  current = { shownSources: shown, shownApps: shown }
}

export function resetShare(): void {
  current = EVERYTHING
}
