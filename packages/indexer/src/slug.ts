/**
 * A registry slug nobody holds yet.
 *
 * The submit flow and the crawler both name a new entry the same way, so the rule lives once: the feed's own name
 * slugified, or the host when the name has nothing sluggable in it, with a numeric suffix on collision. A slug is
 * a public URL segment and therefore permanent (`docs/patterns/registry.md`), which is why a collision gets a new
 * name rather than overwriting the old one.
 */
import { slugify } from '@altshelf/core/source-id'

/** `-2` rather than `-1`, because the second Delta is the second one. */
const FIRST_SUFFIX = 2

export function freeSlug(name: string, url: string, taken: ReadonlySet<string>): string {
  const base = slugify(name) || slugify(new URL(url).hostname)
  if (!taken.has(base)) {
    return base
  }
  for (let suffix = FIRST_SUFFIX; ; suffix += 1) {
    const candidate = `${base}-${suffix}`
    if (!taken.has(candidate)) {
      return candidate
    }
  }
}
