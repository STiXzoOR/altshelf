import { HeroSkeleton } from '@/modules/storefront/skeletons'

/**
 * The static shell every canonical app page prerenders as: the hero, the ribbon, a row of screenshots.
 *
 * `cacheComponents` is on, so reading `params` is request-time work and a page that does it without a boundary
 * above it cannot be prerendered at all — the build says so rather than shipping a slow page quietly. This file is
 * that boundary: Next wraps the segment in `Suspense` with it, the shell goes out at once, and the app's own data
 * streams in behind it under its cache tags (§7.2).
 */
export default function Loading() {
  return <HeroSkeleton tile='app' then='screenshots' />
}
