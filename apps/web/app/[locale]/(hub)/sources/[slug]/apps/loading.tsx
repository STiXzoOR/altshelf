import { TitleSkeleton } from '@/modules/storefront/skeletons'

/** A source's apps list's shell: the title with the search field, then the lockup grid. */
export default function Loading() {
  return <TitleSkeleton trailing grid='lockups' />
}
