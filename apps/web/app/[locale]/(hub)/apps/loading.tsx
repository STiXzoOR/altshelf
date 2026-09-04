import { TitleSkeleton } from '@/modules/storefront/skeletons'

/** The browse page's shell before its title arrives: the title with the search field, then the lockup grid. */
export default function Loading() {
  return <TitleSkeleton lede trailing grid='lockups' />
}
