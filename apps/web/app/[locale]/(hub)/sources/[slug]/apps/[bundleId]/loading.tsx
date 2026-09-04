import { HeroSkeleton } from '@/modules/storefront/skeletons'

/** A source's app page's shell: the hero, the ribbon, a row of screenshots — the canonical page's shape. */
export default function Loading() {
  return <HeroSkeleton tile='app' then='screenshots' />
}
