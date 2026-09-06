import { TitleSkeleton } from '@/modules/storefront/skeletons'

/**
 * The static shell a category page prerenders as: the title, then the lockup grid.
 *
 * `cacheComponents` is on, so reading `params` is request-time work and a page that does it without a boundary
 * above it cannot be prerendered at all — the build says so rather than shipping a slow page quietly. This file is
 * that boundary: Next wraps the segment in `Suspense` with it, the shell goes out at once, and the category's
 * front streams in behind it under the catalogue's cache tag (§7.2).
 */
export default function Loading() {
  return <TitleSkeleton grid='lockups' />
}
