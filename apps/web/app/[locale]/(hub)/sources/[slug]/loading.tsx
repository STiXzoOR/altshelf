import { HeroSkeleton } from '@/modules/storefront/skeletons'

/**
 * The static shell a source's home prerenders as: the hero, then a shelf of cards and the lockups.
 *
 * `cacheComponents` is on, so reading `params` is request-time work and a page that does it without a boundary
 * above it cannot be prerendered at all — the build says so rather than shipping a slow page quietly. This file is
 * that boundary: Next wraps the segment in `Suspense` with it, the shell goes out at once, and the source's own
 * data streams in behind it under its cache tag (§7.2).
 */
export default function Loading() {
  return <HeroSkeleton tile='source' then='shelf' />
}
